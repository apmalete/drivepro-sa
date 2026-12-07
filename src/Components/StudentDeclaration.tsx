import { useEffect, useRef, useState } from "react";
import jsPDF from "jspdf";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  Checkbox,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

import api from "../services/api";

interface Props {
  studentId: number;
  studentName: string;
  idNumber?: string;
}

interface Declaration {
  status: string;
  signed_at?: string;
  date_of_birth?: string;
  document_version?: string;
  guardian_signature_required?: number;
  guardian_name?: string;
}

const getDateOfBirth = (idNumber?: string): string | null => {
  const id = String(idNumber || "");

  if (!/^\d{13}$/.test(id)) return null;

  let total = 0;

  for (let i = 0; i < 13; i++) {
    let digit = Number(id[i]);

    if ((12 - i) % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    total += digit;
  }

  if (total % 10 !== 0) return null;

  const yy = Number(id.substring(0, 2));
  const month = Number(id.substring(2, 4));
  const day = Number(id.substring(4, 6));

  const currentYY = new Date().getFullYear() % 100;
  const year = yy > currentYY ? 1900 + yy : 2000 + yy;

  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getTime() > Date.now()
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const calculateAge = (dob: string | null): number | null => {
  if (!dob) return null;

  const [year, month, day] = dob.split("-").map(Number);
  const today = new Date();

  let age = today.getFullYear() - year;

  if (
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  ) {
    age--;
  }

  return age >= 0 && age <= 120 ? age : null;
};

// Reusable electronic signature pad.
function DeclarationSignaturePad({
  label,
  onChange,
}: {
  label: string;
  onChange: (value: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasSignature, setHasSignature] = useState(false);

  const getPosition = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();

    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDrawing = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const position = getPosition(event);

    if (!canvas || !context || !position) return;

    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);

    drawingRef.current = true;
    context.beginPath();
    context.moveTo(position.x, position.y);
  };

  const draw = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const position = getPosition(event);

    if (!canvas || !context || !position || !drawingRef.current) {
      return;
    }

    event.preventDefault();

    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#111827";

    context.lineTo(position.x, position.y);
    context.stroke();

    setHasSignature(true);
  };

  const stopDrawing = () => {
    const canvas = canvasRef.current;

    drawingRef.current = false;

    if (canvas && hasSignature) {
      onChange(canvas.toDataURL("image/png"));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onChange("");
  };

  useEffect(() => {
    clearSignature();
    // Clear the canvas when the signature pad is first mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box sx={{ mt: 2 }}>
      <Typography fontWeight="bold" sx={{ mb: 1 }}>
        {label}
      </Typography>

      <Paper variant="outlined" sx={{ p: 1 }}>
        <canvas
          ref={canvasRef}
          width={600}
          height={160}
          style={{
            width: "100%",
            height: "160px",
            display: "block",
            background: "#ffffff",
            border: "1px dashed #9ca3af",
            borderRadius: "6px",
            touchAction: "none",
            cursor: "crosshair",
          }}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={stopDrawing}
        />

        <Typography variant="caption" color="text.secondary">
          Sign using your finger, stylus or mouse.
        </Typography>

        <Box sx={{ mt: 1 }}>
          <Button size="small" color="error" onClick={clearSignature}>
            Clear signature
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}

export default function StudentDeclaration({
  studentId,
  studentName,
  idNumber,
}: Props) {
  const [declaration, setDeclaration] = useState<Declaration | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [studentSignature, setStudentSignature] = useState("");
  const [guardianSignature, setGuardianSignature] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [agreed, setAgreed] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const dateOfBirth = getDateOfBirth(idNumber);
  const studentAge = calculateAge(dateOfBirth);
  const isMinor = studentAge !== null && studentAge < 18;

  const isSigned =
    declaration?.status?.toLowerCase() === "signed";

  const loadDeclaration = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/students/${studentId}/declaration`
      );

      setDeclaration(
        response.data?.declaration || { status: "Pending" }
      );
    } catch (err: any) {
      console.error("STUDENT DECLARATION LOAD ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your declaration. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId > 0) {
      loadDeclaration();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const generatePdf = () => {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 18;
    const contentWidth = pageWidth - margin * 2;

    let y = 20;

    const addParagraph = (text: string) => {
      const lines = pdf.splitTextToSize(text, contentWidth);

      if (y + lines.length * 6 > 275) {
        pdf.addPage();
        y = 20;
      }

      pdf.text(lines, margin, y);
      y += lines.length * 6 + 4;
    };

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);

    pdf.text(
      "DRIVING LESSON STUDENT DECLARATION",
      pageWidth / 2,
      y,
      { align: "center" }
    );

    y += 14;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);

    addParagraph(`Student: ${studentName}`);
    addParagraph(`Date of birth: ${dateOfBirth}`);
    addParagraph(`Declaration version: 1.0`);
    addParagraph(
      `Electronic signing date: ${new Date().toLocaleDateString("en-ZA")}`
    );

    y += 3;

    pdf.setFont("helvetica", "bold");
    pdf.text("DECLARATION AND ACKNOWLEDGEMENT", margin, y);
    y += 8;

    pdf.setFont("helvetica", "normal");

    addParagraph(
      "I confirm that I am participating in practical driving lessons provided by the driving school. I understand that learning to drive involves risks, including vehicle movement, road traffic, weather conditions and interaction with other road users."
    );

    addParagraph(
      "I agree to follow the lawful instructions of the driving instructor, obey applicable road traffic laws, use safety equipment as instructed and immediately report any incident, damage, unsafe condition or vehicle defect."
    );

    addParagraph(
      "VEHICLE DAMAGE: I understand that damage may occur to the driving school's vehicle during a lesson. Any alleged responsibility for damage will be assessed according to the facts, applicable law, the conduct of the parties and relevant insurance arrangements. This declaration does not automatically make the student responsible for every incident or every repair cost."
    );

    addParagraph(
      "THIRD-PARTY PROPERTY DAMAGE: I understand that an incident may damage another vehicle or property, including walls, gates, buildings or other objects. Any responsibility for such damage will be determined according to applicable law, the facts of the incident and relevant insurance arrangements."
    );

    addParagraph(
      "I understand that this declaration does not remove or exclude any legal rights or responsibilities that cannot lawfully be excluded. It does not release the driving school or instructor from liability for negligence or other conduct where such liability cannot legally be excluded."
    );

    addParagraph(
      "I confirm that the information provided is accurate and that the declaration has been explained to me in a language I understand. I have had an opportunity to ask questions before signing."
    );

    if (isMinor) {
      y += 3;

      pdf.setFont("helvetica", "bold");
      pdf.text("PARENT / GUARDIAN ACKNOWLEDGEMENT", margin, y);
      y += 8;

      pdf.setFont("helvetica", "normal");

      addParagraph(
        `Guardian name: ${guardianName}. I confirm that I am the parent or lawful guardian of the minor student named above. I acknowledge that the declaration and the risks of practical driving lessons have been explained to me. My signature records my acknowledgement and consent, subject to applicable law.`
      );
    }

    pdf.addPage();
    y = 20;

    const addSignature = (
      title: string,
      signature: string,
      signerName: string
    ) => {
      if (y > 235) {
        pdf.addPage();
        y = 20;
      }

      pdf.setFont("helvetica", "bold");
      pdf.text(title, margin, y);
      y += 6;

      pdf.addImage(signature, "PNG", margin, y, 65, 22);
      y += 26;

      pdf.setFont("helvetica", "normal");
      pdf.text(`Name: ${signerName}`, margin, y);
      y += 14;
    };

    addSignature(
      "STUDENT ELECTRONIC SIGNATURE",
      studentSignature,
      studentName
    );

    if (isMinor) {
      addSignature(
        "PARENT / GUARDIAN ELECTRONIC SIGNATURE",
        guardianSignature,
        guardianName
      );
    }

    pdf.setFont("helvetica", "italic");
    pdf.text(
      "Signed electronically. No staff witness was recorded.",
      margin,
      y
    );

    return pdf;
  };

  const handleSubmit = async () => {
    setError("");
    setMessage("");

    if (!dateOfBirth || studentAge === null) {
      setError(
        "Your ID number could not be validated. Please contact your driving school to correct your student profile."
      );
      return;
    }

    if (!agreed) {
      setError("Please confirm that you have read and understood the declaration.");
      return;
    }

    if (!studentSignature) {
      setError("Your electronic signature is required.");
      return;
    }

    if (isMinor && !guardianName.trim()) {
      setError("Enter your parent or legal guardian's full name.");
      return;
    }

    if (isMinor && !guardianSignature) {
      setError("Your parent or legal guardian must also sign.");
      return;
    }

    try {
      setSaving(true);

      const pdf = generatePdf();
      const dataUrl = pdf.output("datauristring");
      const pdfBase64 = dataUrl.substring(dataUrl.indexOf(",") + 1);

      const response = await api.post(
        `/students/${studentId}/declaration/sign`,
        {
          studentSignature,
          guardianName: isMinor ? guardianName.trim() : null,
          guardianSignature: isMinor ? guardianSignature : null,
          pdfBase64,
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "The declaration could not be saved."
        );
      }

      setDeclaration({
        status: "Signed",
        signed_at: response.data.signedAt,
        date_of_birth: dateOfBirth,
        document_version: response.data.documentVersion,
        guardian_signature_required: isMinor ? 1 : 0,
        guardian_name: isMinor ? guardianName.trim() : undefined,
      });

      setMessage("Your declaration has been signed and submitted successfully.");
      setStudentSignature("");
      setGuardianSignature("");
      setAgreed(false);
    } catch (err: any) {
      console.error("STUDENT DECLARATION SIGNING ERROR:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not save your declaration. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      setError("");

      const response = await api.get(
        `/students/${studentId}/declaration/pdf`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = `Student-Declaration-${studentId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to download the signed declaration."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
          Student Declaration & Liability Acknowledgement
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Read the declaration carefully. You must sign it through your own
          student account.
        </Typography>

        <Divider sx={{ mb: 2 }} />

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 3 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Box sx={{ display: "flex", gap: 2, alignItems: "center", mb: 2 }}>
              <Typography fontWeight="bold">Declaration status:</Typography>

              <Chip
                label={isSigned ? "Signed" : "Pending"}
                color={isSigned ? "success" : "warning"}
              />
            </Box>

            {isSigned ? (
              <>
                <Alert severity="success" sx={{ mb: 2 }}>
                  Your declaration has been submitted successfully.
                </Alert>

                {declaration?.signed_at && (
                  <Typography sx={{ mb: 2 }}>
                    <strong>Signed on:</strong>{" "}
                    {new Date(declaration.signed_at).toLocaleString("en-ZA")}
                  </Typography>
                )}

                <Button
                  variant="outlined"
                  onClick={handleDownload}
                  disabled={downloading}
                >
                  {downloading ? (
                    <CircularProgress size={20} />
                  ) : (
                    "Download My Signed Declaration"
                  )}
                </Button>
              </>
            ) : !dateOfBirth || studentAge === null ? (
              <Alert severity="error">
                Your South African ID number could not be validated. Please
                contact your driving school to correct your student profile
                before signing.
              </Alert>
            ) : (
              <>
                <Alert severity={isMinor ? "warning" : "info"} sx={{ mb: 2 }}>
                  Your date of birth is verified from your ID number.{" "}
                  {isMinor
                    ? "You are under 18. A parent or legal guardian must also sign."
                    : "You are 18 or older. Your own signature is required."}
                </Alert>

                <Typography variant="h6" sx={{ mt: 2 }}>
                  Declaration terms
                </Typography>

                <Paper variant="outlined" sx={{ p: 2, mt: 1 }}>
                  <Typography paragraph>
                    I understand that practical driving lessons involve risks,
                    including vehicle movement, road traffic, weather
                    conditions and interaction with other road users.
                  </Typography>

                  <Typography paragraph>
                    I agree to follow lawful instructor instructions, obey
                    road traffic laws and report incidents, damage and unsafe
                    conditions.
                  </Typography>

                  <Typography paragraph>
                    I understand that damage may occur to the driving school's
                    vehicle. Responsibility for damage will be assessed
                    according to the facts, applicable law and relevant
                    insurance arrangements.
                  </Typography>

                  <Typography paragraph>
                    I understand that an incident may also damage third-party
                    property, including other vehicles, walls, gates and
                    buildings. Responsibility will be assessed according to
                    applicable law, the facts and relevant insurance
                    arrangements.
                  </Typography>

                  <Typography paragraph>
                    This declaration does not remove legal rights or exclude
                    liability that cannot lawfully be excluded, including
                    liability for negligence where the law does not permit
                    exclusion.
                  </Typography>

                  <Typography>
                    I confirm that this declaration has been explained to me
                    and that I have had an opportunity to ask questions.
                  </Typography>
                </Paper>

                <Typography sx={{ mt: 2 }}>
                  <strong>Student signing:</strong> {studentName}
                </Typography>

                <DeclarationSignaturePad
                  label="Student signature"
                  onChange={setStudentSignature}
                />

                {isMinor && (
                  <>
                    <Divider sx={{ my: 3 }} />

                    <Typography variant="h6">
                      Parent / Legal Guardian Details
                    </Typography>

                    <TextField
                      fullWidth
                      label="Parent or legal guardian full name"
                      value={guardianName}
                      onChange={(event) =>
                        setGuardianName(event.target.value)
                      }
                      margin="normal"
                    />

                    <DeclarationSignaturePad
                      label="Parent / guardian signature"
                      onChange={setGuardianSignature}
                    />
                  </>
                )}

                <FormControlLabel
                  sx={{ mt: 2, alignItems: "flex-start" }}
                  control={
                    <Checkbox
                      checked={agreed}
                      onChange={(event) => setAgreed(event.target.checked)}
                    />
                  }
                  label="I confirm that I have read and understood this declaration and that the information provided is correct."
                />

                <Button
                  fullWidth
                  variant="contained"
                  color="success"
                  sx={{ mt: 2, py: 1.4 }}
                  disabled={saving}
                  onClick={handleSubmit}
                >
                  {saving ? (
                    <CircularProgress size={22} color="inherit" />
                  ) : (
                    "Sign and Submit Declaration"
                  )}
                </Button>
              </>
            )}
          </>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}

        {message && (
          <Alert severity="success" sx={{ mt: 2 }}>
            {message}
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
