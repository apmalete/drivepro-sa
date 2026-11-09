
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  Typography,
  Divider,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Paper,
  TextField,
  Chip,
  Alert,
  Box,
  CircularProgress,
} from "@mui/material";

import type { Student } from "../types/Student";
import type { Payment } from "../types/Payment";

import { getStudentPayments } from "../services/paymentService";

import {
  getStudentLessons,
  type Lesson,
} from "../services/lessonService";

import { generateStudentStatement } from "../utils/pdfGenerator";

interface Props {
  open: boolean;
  student: Student | null;
  onClose: () => void;
  onNewPayment: (student: Student) => void;
  onBookLesson: (student: Student) => void;
}

interface Declaration {
  id?: number;
  status: string;
  date_of_birth?: string;
  student_signer_name?: string;
  guardian_name?: string;
  guardian_signature_required?: number;
  signed_at?: string;
  document_version?: string;
  file_name?: string;
}

const API_URL = "http://localhost:5000";

const SignaturePad = ({
  label,
  onChange,
}: {
  label: string;
  onChange: (signature: string) => void;
}) => {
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

    if (
      !canvas ||
      !context ||
      !position ||
      !drawingRef.current
    ) {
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
  }, [label]);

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

        <Typography
          variant="caption"
          color="text.secondary"
        >
          Sign using your finger, stylus or mouse.
        </Typography>

        <Box sx={{ mt: 1 }}>
          <Button
            size="small"
            color="error"
            onClick={clearSignature}
          >
            Clear signature
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default function StudentProfile({
  open,
  student,
  onClose,
  onNewPayment,
  onBookLesson,
}: Props) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);

  const [declaration, setDeclaration] =
    useState<Declaration | null>(null);

  const [declarationOpen, setDeclarationOpen] =
    useState(false);

  const [dateOfBirth, setDateOfBirth] = useState("");
  const [studentSignerName, setStudentSignerName] =
    useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianSignature, setGuardianSignature] =
    useState("");
  const [studentSignature, setStudentSignature] =
    useState("");

  const [savingDeclaration, setSavingDeclaration] =
    useState(false);

  const [declarationMessage, setDeclarationMessage] =
    useState("");

  const [declarationError, setDeclarationError] =
    useState("");

  const [loadingDeclaration, setLoadingDeclaration] =
    useState(false);

  const getCurrentUser = () => {
    try {
      const storedUser = localStorage.getItem("user");

      if (!storedUser) return null;

      return JSON.parse(storedUser);
    } catch (error) {
      console.error("ERROR READING CURRENT USER:", error);
      return null;
    }
  };

  const currentUser = getCurrentUser();

  const currentRole = String(currentUser?.role || "")
    .trim()
    .toLowerCase();

  const canViewFinancialInformation =
    currentRole === "administrator" ||
    currentRole === "admin" ||
    currentRole === "system administrator" ||
    currentRole === "receptionist";

  const canManageDeclaration = false;

  const getAuthHeaders = () => {
    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      currentUser?.token;

    if (!token) {
      throw new Error(
        "Your login token could not be found. Please sign in again."
      );
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  const calculateAge = (dob: string) => {
    if (!dob) return null;

    const birthDate = new Date(`${dob}T00:00:00`);

    if (Number.isNaN(birthDate.getTime())) return null;

    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    if (
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() &&
        today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  const studentAge = calculateAge(dateOfBirth);
  const isMinor = studentAge !== null && studentAge < 18;

  useEffect(() => {
    if (!open || !student?.id) return;

    if (canViewFinancialInformation) {
      loadPayments(student.id);
    } else {
      setPayments([]);
    }

    loadLessons(student.fullname);
    loadDeclaration(student.id);
  }, [open, student?.id, canViewFinancialInformation]);

  const loadPayments = async (studentId: number) => {
    try {
      const data = await getStudentPayments(studentId);
      setPayments(data);
    } catch (error) {
      console.error("Error loading student payments:", error);
      setPayments([]);
    }
  };

  const loadLessons = async (studentName: string) => {
    try {
      const data = await getStudentLessons(studentName);
      setLessons(data);
    } catch (error) {
      console.error("Error loading student lessons:", error);
      setLessons([]);
    }
  };

  const loadDeclaration = async (studentId: number) => {
    try {
      setLoadingDeclaration(true);

      const response = await axios.get(
        `${API_URL}/students/${studentId}/declaration`,
        { headers: getAuthHeaders() }
      );

      const record = response.data?.declaration || {
        status: "Pending",
      };

      setDeclaration(record);

      if (record.date_of_birth) {
        setDateOfBirth(record.date_of_birth);
      }

      if (record.student_signer_name) {
        setStudentSignerName(record.student_signer_name);
      }

      if (record.guardian_name) {
        setGuardianName(record.guardian_name);
      }
    } catch (error) {
      console.error("Error loading declaration:", error);
      setDeclaration({ status: "Pending" });
    } finally {
      setLoadingDeclaration(false);
    }
  };

  const handlePrintStatement = () => {
    if (!student || !canViewFinancialInformation) return;

    generateStudentStatement(student, payments, lessons);
  };

  const openDeclarationForm = () => {
    setDeclarationMessage("");
    setDeclarationError("");
    setStudentSignerName(student?.fullname || "");
    setStudentSignature("");
    setGuardianSignature("");
    setDeclarationOpen(true);
  };

  const generateDeclarationPdf = () => {
    if (!student) {
      throw new Error("No student selected.");
    }

    if (!studentSignature) {
      throw new Error("The student's signature is required.");
    }

    if (isMinor && !guardianSignature) {
      throw new Error("The guardian's signature is required.");
    }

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
    pdf.text("DRIVING LESSON STUDENT DECLARATION", pageWidth / 2, y, {
      align: "center",
    });

    y += 12;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);

    addParagraph(`Student: ${student.fullname}`);
    addParagraph(`Student number: ${student.studentNo || "Not supplied"}`);
    addParagraph(`ID number: ${student.idNumber || "Not supplied"}`);
    addParagraph(`Date of birth: ${dateOfBirth}`);
    addParagraph(`Declaration version: 1.0`);
    addParagraph(`Signing date: ${new Date().toLocaleDateString("en-ZA")}`);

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

    y += 3;

    if (isMinor) {
      pdf.setFont("helvetica", "bold");
      pdf.text("PARENT / GUARDIAN ACKNOWLEDGEMENT", margin, y);
      y += 8;

      pdf.setFont("helvetica", "normal");

      addParagraph(
        `Guardian name: ${guardianName}. I confirm that I am the parent or lawful guardian of the minor student named above. I acknowledge that the declaration and the risks of practical driving lessons have been explained to me. My signature records my acknowledgement and consent, subject to applicable law.`
      );
    }

    const addSignature = (
      title: string,
      signature: string,
      signer: string
    ) => {
      if (y > 220) {
        pdf.addPage();
        y = 20;
      }

      pdf.setFont("helvetica", "bold");
      pdf.text(title, margin, y);
      y += 6;

      pdf.addImage(signature, "PNG", margin, y, 65, 22);
      y += 25;

      pdf.setFont("helvetica", "normal");
      pdf.text(`Name: ${signer}`, margin, y);
      y += 10;
    };

    pdf.addPage();
    y = 20;

    addSignature(
      "STUDENT SIGNATURE",
      studentSignature,
      studentSignerName
    );

    if (isMinor) {
      addSignature(
        "PARENT / GUARDIAN SIGNATURE",
        guardianSignature,
        guardianName
      );
    }

    pdf.setFont("helvetica", "bold");
    pdf.text("STAFF WITNESS", margin, y);
    y += 8;

    pdf.setFont("helvetica", "normal");
    pdf.text(
      `Witness: ${currentUser?.fullname || currentUser?.name || currentUser?.username || "Authorised staff member"}`,
      margin,
      y
    );

    y += 7;

    pdf.text(
      `Witness date: ${new Date().toLocaleDateString("en-ZA")}`,
      margin,
      y
    );

    return pdf;
  };

  const handleSignDeclaration = async () => {
    if (!student?.id) return;

    setDeclarationError("");
    setDeclarationMessage("");

    if (!canManageDeclaration) {
      setDeclarationError(
        "Only authorised school staff can witness and submit this declaration."
      );
      return;
    }

    if (!dateOfBirth || studentAge === null) {
      setDeclarationError("Enter a valid date of birth.");
      return;
    }

    if (!studentSignerName.trim()) {
      setDeclarationError("Enter the student's signing name.");
      return;
    }

    if (!studentSignature) {
      setDeclarationError("The student must sign the declaration.");
      return;
    }

    if (isMinor && !guardianName.trim()) {
      setDeclarationError("Enter the parent or guardian's name.");
      return;
    }

    if (isMinor && !guardianSignature) {
      setDeclarationError("The parent or guardian must sign.");
      return;
    }

    try {
      setSavingDeclaration(true);

      const pdf = generateDeclarationPdf();
      const pdfDataUrl = pdf.output("datauristring");
      const pdfBase64 = pdfDataUrl.substring(pdfDataUrl.indexOf(",") + 1);

      const response = await axios.post(
        `${API_URL}/students/${student.id}/declaration/sign`,
        {
          dateOfBirth,
          studentSignerName: studentSignerName.trim(),
          studentSignature,
          guardianName: isMinor ? guardianName.trim() : null,
          guardianSignature: isMinor ? guardianSignature : null,
          pdfBase64,
        },
        {
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
        }
      );

      setDeclaration({
        status: response.data.status || "Signed",
        date_of_birth: dateOfBirth,
        student_signer_name: studentSignerName,
        guardian_name: isMinor ? guardianName : undefined,
        guardian_signature_required: isMinor ? 1 : 0,
        signed_at: response.data.signedAt,
        document_version: response.data.documentVersion,
      });

      setDeclarationMessage(
        "Declaration signed and saved successfully."
      );

      setDeclarationOpen(false);
      await loadDeclaration(student.id);
    } catch (error: any) {
      console.error("DECLARATION SIGNING ERROR:", error);

      setDeclarationError(
        error.response?.data?.message ||
          error.message ||
          "Could not save the declaration."
      );
    } finally {
      setSavingDeclaration(false);
    }
  };

  const handleDownloadDeclaration = async () => {
    if (!student?.id) return;

    try {
      const response = await axios.get(
        `${API_URL}/students/${student.id}/declaration/pdf`,
        {
          headers: getAuthHeaders(),
          responseType: "blob",
        }
      );

      const fileUrl = URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = fileUrl;
      link.download = `Student-Declaration-${student.studentNo || student.id}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(fileUrl);
    } catch (error) {
      console.error("DECLARATION DOWNLOAD ERROR:", error);
      setDeclarationError("Could not download the signed declaration.");
    }
  };

  if (!student) return null;

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
        <DialogTitle>
          ðŸ‘¨â€ðŸŽ“ Student Profile
        </DialogTitle>

        <DialogContent>
          <Typography variant="h6" sx={{ mt: 1 }}>
            Personal Information
          </Typography>

          <Divider sx={{ mb: 2 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Student No:</strong> {student.studentNo}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Full Name:</strong> {student.fullname}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>ID Number:</strong> {student.idNumber}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Gender:</strong> {student.gender}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Phone:</strong> {student.phone}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Email:</strong> {student.email}</Typography>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Typography><strong>Address:</strong> {student.address}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Status:</strong> {student.status}</Typography>
            </Grid>
          </Grid>

          <Typography variant="h6" sx={{ mt: 4 }}>
            Driving Information
          </Typography>

          <Divider sx={{ mb: 2 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Learner Number:</strong> {student.learnerNumber}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Licence Code:</strong> {student.licenceCode}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Instructor:</strong> {student.instructor}</Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography><strong>Vehicle:</strong> {student.vehicle}</Typography>
            </Grid>
          </Grid>

          {/* STUDENT DECLARATION */}
          <Typography variant="h6" sx={{ mt: 4 }}>
            Student Declaration & Liability Acknowledgement
          </Typography>

          <Divider sx={{ mb: 2 }} />

          <Paper variant="outlined" sx={{ p: 2 }}>
            {loadingDeclaration ? (
              <CircularProgress size={24} />
            ) : (
              <Box>
                <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
                  <Typography>
                    <strong>Declaration status:</strong>
                  </Typography>

                  <Chip
                    label={
                      declaration?.status?.toLowerCase() === "signed"
                        ? "Signed"
                        : "Pending"
                    }
                    color={
                      declaration?.status?.toLowerCase() === "signed"
                        ? "success"
                        : "warning"
                    }
                  />
                </Box>

                {declaration?.signed_at && (
                  <Typography sx={{ mt: 1 }}>
                    <strong>Signed on:</strong>{" "}
                    {new Date(declaration.signed_at).toLocaleString()}
                  </Typography>
                )}

                {declaration?.document_version && (
                  <Typography sx={{ mt: 1 }}>
                    <strong>Document version:</strong>{" "}
                    {declaration.document_version}
                  </Typography>
                )}

                {declarationMessage && (
                  <Alert severity="success" sx={{ mt: 2 }}>
                    {declarationMessage}
                  </Alert>
                )}

                {declarationError && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    {declarationError}
                  </Alert>
                )}

                <Box sx={{ display: "flex", gap: 1, mt: 2, flexWrap: "wrap" }}>
                  {canManageDeclaration && (
                    <Button
                      variant="contained"
                      color="primary"
                      onClick={openDeclarationForm}
                    >
                      {declaration?.status?.toLowerCase() === "signed"
                        ? "Renew Declaration"
                        : "Sign Declaration"}
                    </Button>
                  )}

                  {declaration?.status?.toLowerCase() === "signed" && (
                    <Button
                      variant="outlined"
                      onClick={handleDownloadDeclaration}
                    >
                      Download Signed PDF
                    </Button>
                  )}
                </Box>
              </Box>
            )}
          </Paper>

          {/* FINANCIAL INFORMATION */}
          {canViewFinancialInformation && (
            <>
              <Typography variant="h6" sx={{ mt: 4 }}>
                Financial Information
              </Typography>

              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                {[
                  ["Course Fee", student.courseFee],
                  ["Amount Paid", student.amountPaid],
                  ["Balance", student.balance],
                ].map(([label, amount]) => (
                  <Grid size={{ xs: 12, md: 4 }} key={String(label)}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="body2">{label}</Typography>
                      <Typography variant="h6" sx={{ mt: 1 }}>
                        R {Number(amount || 0).toFixed(2)}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>

              <Typography variant="h6" sx={{ mt: 4 }}>
                ðŸ’³ Payment History
              </Typography>

              <Divider sx={{ mb: 2 }} />

              <Paper variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Receipt</strong></TableCell>
                      <TableCell><strong>Date</strong></TableCell>
                      <TableCell><strong>Method</strong></TableCell>
                      <TableCell align="right"><strong>Amount</strong></TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {payments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} align="center">
                          No payment history found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>{payment.receiptNo}</TableCell>
                          <TableCell>{payment.paymentDate}</TableCell>
                          <TableCell>{payment.paymentMethod}</TableCell>
                          <TableCell align="right">
                            R {Number(payment.amount).toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Paper>
            </>
          )}

          {/* LESSON HISTORY */}
          <Typography variant="h6" sx={{ mt: 4 }}>
            ðŸ“… Lesson History
          </Typography>

          <Divider sx={{ mb: 2 }} />

          <Paper variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Date</strong></TableCell>
                  <TableCell><strong>Time</strong></TableCell>
                  <TableCell><strong>Instructor</strong></TableCell>
                  <TableCell><strong>Vehicle</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {lessons.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      No lesson history found.
                    </TableCell>
                  </TableRow>
                ) : (
                  lessons.map((lesson) => (
                    <TableRow key={lesson.id}>
                      <TableCell>{lesson.lesson_date}</TableCell>
                      <TableCell>{lesson.lesson_time}</TableCell>
                      <TableCell>{lesson.instructor}</TableCell>
                      <TableCell>{lesson.vehicle}</TableCell>
                      <TableCell>{lesson.status}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>
        </DialogContent>

        <DialogActions>
          {canViewFinancialInformation && (
            <>
              <Button
                variant="contained"
                color="primary"
                onClick={handlePrintStatement}
              >
                ðŸ–¨ Print Statement
              </Button>

              <Button
                variant="contained"
                color="success"
                onClick={() => onNewPayment(student)}
              >
                ðŸ’³ New Payment
              </Button>
            </>
          )}

          <Button
            variant="contained"
            color="secondary"
            onClick={() => onBookLesson(student)}
          >
            ðŸ“… Book Lesson
          </Button>

          <Button color="inherit" onClick={onClose}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* DECLARATION SIGNING DIALOG */}
      <Dialog
        open={declarationOpen}
        onClose={() => !savingDeclaration && setDeclarationOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          Student Declaration Signing
        </DialogTitle>

        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            Explain the declaration to the student before signing.
            A parent or guardian must also sign when the student is under 18.
          </Alert>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Student full name"
                value={studentSignerName}
                onChange={(event) => setStudentSignerName(event.target.value)}
                margin="normal"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="date"
                label="Date of birth"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
                InputLabelProps={{ shrink: true }}
                inputProps={{
                  max: new Date().toISOString().split("T")[0],
                }}
                margin="normal"
              />
            </Grid>
          </Grid>

          {studentAge !== null && (
            <Alert severity={isMinor ? "warning" : "success"} sx={{ mt: 2 }}>
              Student age: {studentAge}.{" "}
              {isMinor
                ? "Parent or guardian signature is required."
                : "Student can sign as an adult."}
            </Alert>
          )}

          <Typography variant="h6" sx={{ mt: 3 }}>
            Declaration terms
          </Typography>

          <Paper variant="outlined" sx={{ p: 2, mt: 1 }}>
            <Typography paragraph>
              I understand that practical driving lessons involve risks,
              including vehicle movement, road traffic, weather conditions
              and interaction with other road users.
            </Typography>

            <Typography paragraph>
              I agree to follow lawful instructor instructions, obey road
              traffic laws and report incidents, damage and unsafe conditions.
            </Typography>

            <Typography paragraph>
              I understand that damage may occur to the driving school's
              vehicle. Responsibility for damage will be assessed according
              to the facts, applicable law and relevant insurance arrangements.
            </Typography>

            <Typography paragraph>
              I understand that an incident may also damage third-party
              property, including other vehicles, walls, gates and buildings.
              Responsibility will be assessed according to applicable law,
              the facts and relevant insurance arrangements.
            </Typography>

            <Typography paragraph>
              This declaration does not remove legal rights or exclude
              liability that cannot lawfully be excluded, including liability
              for negligence where the law does not permit exclusion.
            </Typography>

            <Typography>
              I confirm that this declaration has been explained to me and
              that I have had an opportunity to ask questions.
            </Typography>
          </Paper>

          <SignaturePad
            label="Student signature"
            onChange={setStudentSignature}
          />

          {isMinor && (
            <>
              <Divider sx={{ my: 3 }} />

              <Typography variant="h6">
                Parent / Guardian details
              </Typography>

              <TextField
                fullWidth
                label="Parent or guardian full name"
                value={guardianName}
                onChange={(event) => setGuardianName(event.target.value)}
                margin="normal"
              />

              <SignaturePad
                label="Parent / guardian signature"
                onChange={setGuardianSignature}
              />
            </>
          )}

          {declarationError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {declarationError}
            </Alert>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            color="inherit"
            disabled={savingDeclaration}
            onClick={() => setDeclarationOpen(false)}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="success"
            disabled={savingDeclaration}
            onClick={handleSignDeclaration}
          >
            {savingDeclaration ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              "Generate PDF & Save Declaration"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}



