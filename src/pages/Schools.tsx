
import { useEffect, useState } from "react";

import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  Select,
  MenuItem,
  FormControl,
  Stack,
  Tooltip,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import api from "../services/api";

// ==========================================
// SCHOOL TYPE
// ==========================================

type School = {
  id?: number;
  schoolName: string;
  phone: string;
  email: string;
  address: string;
  registrationNumber: string;
  status: string;
  logo?: string;
  booking_code?: string | null;
};

// ==========================================
// EMPTY SCHOOL
// ==========================================

const emptySchool: School = {
  schoolName: "",
  phone: "",
  email: "",
  address: "",
  registrationNumber: "",
  status: "Active",
  logo: "",
};

// ==========================================
// LOGO HELPERS
// ==========================================

const allowedLogoTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

function getLogoUrl(logo?: string): string {
  if (!logo) return "";

  if (/^https?:\/\//i.test(logo)) {
    return logo;
  }

  const baseURL =
    api.defaults.baseURL || "http://localhost:5000";

  const origin = baseURL
    .replace(/\/api\/?$/i, "")
    .replace(/\/+$/, "");

  return `${origin}${logo.startsWith("/") ? logo : `/${logo}`}`;
}

// ==========================================
// BOOKING LINK HELPERS
// ==========================================

function getBookingUrl(bookingCode?: string | null): string {
  if (!bookingCode) return "";

  const origin = window.location.origin.replace(/\/+$/, "");

  return `${origin}/book-lesson/${encodeURIComponent(bookingCode)}`;
}

async function copyBookingLink(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    alert("Booking link copied successfully.");
  } catch (error) {
    console.error("COPY BOOKING LINK ERROR:", error);
    alert("Could not copy the booking link. Please copy it manually.");
  }
}

function openBookingLink(url: string) {
  if (!url) return;

  window.open(url, "_blank", "noopener,noreferrer");
}

function shareBookingLink(school: School) {
  const url = getBookingUrl(school.booking_code);

  if (!url) {
    alert("This school does not have a booking code.");
    return;
  }

  const text = `Book your driving lessons with ${school.schoolName} using this link: ${url}`;

  window.open(
    `https://wa.me/?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener,noreferrer"
  );
}

// ==========================================
// PAGE
// ==========================================

export default function Schools() {
  const [schools, setSchools] = useState<School[]>([]);
  const [school, setSchool] = useState<School>({ ...emptySchool });

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");

  // ========================================
  // LOAD SCHOOLS
  // ========================================

  useEffect(() => {
    void loadSchools();
  }, []);

  async function loadSchools() {
    try {
      setLoading(true);

      const response = await api.get<School[]>("/schools");

      setSchools(response.data || []);
    } catch (error) {
      console.error("GET SCHOOLS ERROR:", error);
      alert("Failed to load schools.");
    } finally {
      setLoading(false);
    }
  }

  // ========================================
  // RESET LOGO
  // ========================================

  function resetLogo() {
    setLogoFile(null);
    setLogoPreview("");
  }

  // ========================================
  // ADD SCHOOL
  // ========================================

  function handleAdd() {
    setSchool({ ...emptySchool });
    setEditingId(null);
    resetLogo();
    setOpen(true);
  }

  // ========================================
  // EDIT SCHOOL
  // ========================================

  function handleEdit(selectedSchool: School) {
    setSchool({ ...selectedSchool });
    setEditingId(selectedSchool.id ?? null);
    setLogoFile(null);
    setLogoPreview(getLogoUrl(selectedSchool.logo));
    setOpen(true);
  }

  // ========================================
  // HANDLE TEXT CHANGES
  // ========================================

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setSchool((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // ========================================
  // LOGO UPLOAD
  // ========================================

  function handleLogoChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file) return;

    if (!allowedLogoTypes.includes(file.type)) {
      alert("Please select a PNG, JPG/JPEG, or WebP image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("The logo must be 2 MB or smaller.");
      return;
    }

    if (logoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(logoPreview);
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  // ========================================
  // SAVE SCHOOL
  // ========================================

  async function handleSave() {
    if (!school.schoolName.trim()) {
      alert("School name is required.");
      return;
    }

    try {
      setSaving(true);

      let schoolToSave: School = {
        ...school,
        schoolName: school.schoolName.trim(),
      };

      if (logoFile) {
        const formData = new FormData();
        formData.append("logo", logoFile);

        const uploadResponse = await api.post(
          "/upload/school-logo",
          formData
        );

        if (!uploadResponse.data?.path) {
          throw new Error("The server did not return the logo path.");
        }

        schoolToSave = {
          ...schoolToSave,
          logo: uploadResponse.data.path,
        };
      }

      if (editingId !== null) {
        await api.put(`/schools/${editingId}`, schoolToSave);

        alert("School updated successfully.");
      } else {
        await api.post("/schools", schoolToSave);

        alert("School added successfully.");
      }

      setOpen(false);
      setSchool({ ...emptySchool });
      setEditingId(null);
      resetLogo();

      await loadSchools();
    } catch (error: any) {
      console.error("SAVE SCHOOL ERROR:", error);

      alert(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to save school."
      );
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // CHANGE SCHOOL STATUS
  // ========================================

  async function handleStatusChange(id: number, status: string) {
    try {
      await api.patch(`/schools/${id}/status`, { status });
      await loadSchools();
    } catch (error) {
      console.error("UPDATE SCHOOL STATUS ERROR:", error);
      alert("Failed to update school status.");
    }
  }

  // ========================================
  // CLOSE DIALOG
  // ========================================

  function handleClose() {
    if (saving) return;

    setOpen(false);
    setSchool({ ...emptySchool });
    setEditingId(null);

    if (logoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(logoPreview);
    }

    resetLogo();
  }

  // ========================================
  // PAGE DESIGN
  // ========================================

  return (
    <Box
      sx={{
        p: { xs: 1.5, sm: 2.5 },
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        overflowX: "hidden",
      }}
    >
      {/* PAGE HEADER */}

      <Card
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: 3,
          border: "1px solid #E5EAF2",
        }}
      >
        <CardContent>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={2}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="h4"
                fontWeight={800}
                sx={{
                  fontSize: { xs: 23, md: 30 },
                  color: "#172B4D",
                }}
              >
                School Management
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Manage all driving schools registered on DrivePro-SA.
              </Typography>
            </Box>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              sx={{ flexShrink: 0 }}
            >
              Add School
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* SCHOOL DIRECTORY */}

      <Box sx={{ mb: 2 }}>
        <Typography
          variant="h6"
          fontWeight={800}
          color="#172B4D"
        >
          Registered Schools ({schools.length})
        </Typography>

        <Typography variant="body2" color="text.secondary">
          Manage school details, status and public booking links.
        </Typography>
      </Box>

      {loading ? (
        <Card sx={{ p: 4, textAlign: "center" }}>
          Loading schools...
        </Card>
      ) : schools.length === 0 ? (
        <Card sx={{ p: 4, textAlign: "center" }}>
          <Typography color="text.secondary">
            No schools found.
          </Typography>
        </Card>
      ) : (
        <Stack spacing={2}>
          {schools.map((item) => {
            const bookingUrl = getBookingUrl(item.booking_code);

            return (
              <Card
                key={item.id}
                elevation={0}
                sx={{
                  width: "100%",
                  minWidth: 0,
                  border: "1px solid #E5EAF2",
                  borderRadius: 3,
                  overflow: "hidden",
                  boxShadow: "0 3px 12px rgba(16,42,80,0.04)",
                }}
              >
                <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
                  {/* SCHOOL NAME AND LOGO */}

                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={2}
                    sx={{ mb: 2 }}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1.5}
                      sx={{ minWidth: 0 }}
                    >
                      {item.logo ? (
                        <Box
                          component="img"
                          src={getLogoUrl(item.logo)}
                          alt={`${item.schoolName} logo`}
                          sx={{
                            width: 55,
                            height: 55,
                            objectFit: "contain",
                            border: "1px solid #E5EAF2",
                            borderRadius: 2,
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <Box
                          sx={{
                            width: 55,
                            height: 55,
                            borderRadius: 2,
                            bgcolor: "#EDF3FF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#3267E8",
                            fontWeight: 800,
                            flexShrink: 0,
                          }}
                        >
                          {item.schoolName.charAt(0).toUpperCase()}
                        </Box>
                      )}

                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          fontWeight={800}
                          color="#172B4D"
                          sx={{ overflowWrap: "anywhere" }}
                        >
                          {item.schoolName}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          School ID: {item.id}
                        </Typography>
                      </Box>
                    </Stack>

                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<EditIcon />}
                      onClick={() => handleEdit(item)}
                      sx={{ flexShrink: 0 }}
                    >
                      Edit
                    </Button>
                  </Stack>

                  {/* SCHOOL INFORMATION */}

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, minmax(0, 1fr))",
                        lg: "repeat(3, minmax(0, 1fr))",
                      },
                      gap: 2,
                      py: 2,
                      borderTop: "1px solid #E5EAF2",
                      borderBottom: "1px solid #E5EAF2",
                    }}
                  >
                    {[
                      {
                        label: "Phone",
                        value: item.phone || "-",
                      },
                      {
                        label: "Email",
                        value: item.email || "-",
                      },
                      {
                        label: "Registration Number",
                        value: item.registrationNumber || "-",
                      },
                      {
                        label: "Address",
                        value: item.address || "-",
                      },
                    ].map((detail) => (
                      <Box key={detail.label} sx={{ minWidth: 0 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={700}
                        >
                          {detail.label}
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{
                            overflowWrap: "anywhere",
                            mt: 0.4,
                          }}
                        >
                          {detail.value}
                        </Typography>
                      </Box>
                    ))}

                    {/* STATUS */}

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={700}
                      >
                        School Status
                      </Typography>

                      <Box sx={{ mt: 0.5 }}>
                        <FormControl size="small" fullWidth>
                          <Select
                            value={item.status || "Active"}
                            onChange={(e) => {
                              if (item.id) {
                                void handleStatusChange(
                                  item.id,
                                  e.target.value
                                );
                              }
                            }}
                          >
                            <MenuItem value="Active">Active</MenuItem>
                            <MenuItem value="Inactive">Inactive</MenuItem>
                          </Select>
                        </FormControl>
                      </Box>
                    </Box>
                  </Box>

                  {/* BOOKING LINK */}

                  <Box sx={{ mt: 2 }}>
                    <Typography
                      variant="subtitle2"
                      fontWeight={800}
                      color="#172B4D"
                      sx={{ mb: 1 }}
                    >
                      Public Booking Link
                    </Typography>

                    {bookingUrl ? (
                      <>
                        <Box
                          sx={{
                            bgcolor: "#F4F7FC",
                            border: "1px solid #E5EAF2",
                            borderRadius: 2,
                            p: 1.5,
                            mb: 1.5,
                            minWidth: 0,
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              overflowWrap: "anywhere",
                              color: "text.secondary",
                            }}
                          >
                            {bookingUrl}
                          </Typography>
                        </Box>

                        <Stack
                          direction="row"
                          spacing={1}
                          useFlexGap
                          flexWrap="wrap"
                        >
                          <Tooltip title="Copy booking link">
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<ContentCopyIcon />}
                              onClick={() =>
                                void copyBookingLink(bookingUrl)
                              }
                            >
                              Copy
                            </Button>
                          </Tooltip>

                          <Tooltip title="Open booking page">
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<OpenInNewIcon />}
                              onClick={() =>
                                openBookingLink(bookingUrl)
                              }
                            >
                              Open
                            </Button>
                          </Tooltip>

                          <Tooltip title="Share booking link on WhatsApp">
                            <Button
                              size="small"
                              color="success"
                              variant="outlined"
                              startIcon={<WhatsAppIcon />}
                              onClick={() => shareBookingLink(item)}
                            >
                              Share
                            </Button>
                          </Tooltip>
                        </Stack>
                      </>
                    ) : (
                      <Typography color="error" variant="body2">
                        No booking code available.
                      </Typography>
                    )}
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}

      {/* ADD / EDIT SCHOOL DIALOG */}

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {editingId !== null
            ? "Edit Driving School"
            : "Add Driving School"}
        </DialogTitle>

        <DialogContent>
          <TextField
            fullWidth
            label="School Name"
            name="schoolName"
            value={school.schoolName}
            onChange={handleChange}
            margin="normal"
            required
          />

          <TextField
            fullWidth
            label="Phone"
            name="phone"
            value={school.phone}
            onChange={handleChange}
            margin="normal"
          />

          <TextField
            fullWidth
            label="Email"
            name="email"
            type="email"
            value={school.email}
            onChange={handleChange}
            margin="normal"
          />

          <TextField
            fullWidth
            label="Address"
            name="address"
            value={school.address}
            onChange={handleChange}
            margin="normal"
            multiline
            rows={2}
          />

          <TextField
            fullWidth
            label="Registration Number"
            name="registrationNumber"
            value={school.registrationNumber}
            onChange={handleChange}
            margin="normal"
          />

          {/* SCHOOL LOGO UPLOAD */}

          <Box sx={{ mt: 3 }}>
            <Typography
              variant="subtitle1"
              fontWeight="bold"
              sx={{ mb: 1 }}
            >
              Driving School Logo
            </Typography>

            {logoPreview && (
              <Box
                component="img"
                src={logoPreview}
                alt="School logo preview"
                sx={{
                  display: "block",
                  width: 120,
                  height: 120,
                  objectFit: "contain",
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                  p: 1,
                  mb: 2,
                }}
              />
            )}

            <Button
              component="label"
              variant="outlined"
              startIcon={<CloudUploadIcon />}
            >
              {logoFile ? "Choose Another Logo" : "Choose Logo"}

              <input
                hidden
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoChange}
              />
            </Button>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1 }}
            >
              PNG, JPG/JPEG, or WebP. Maximum file size: 2 MB.
            </Typography>

            {logoFile && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Selected: {logoFile.name}
              </Typography>
            )}
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClose} disabled={saving}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : editingId !== null
                ? "Update School"
                : "Add School"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
