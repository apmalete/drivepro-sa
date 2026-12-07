
import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
  CircularProgress,
} from "@mui/material";

import SaveIcon from "@mui/icons-material/Save";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import EditIcon from "@mui/icons-material/Edit";

type Instructor = {
  id?: number;
  name: string;
  phone: string;
  licence: string;
  experience: string;
  status?: string;
};

type InstructorFormProps = {
  onSave: (instructor: Instructor) => Promise<void>;
  editingInstructor: Instructor | null;
};

function InstructorForm({
  onSave,
  editingInstructor,
}: InstructorFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [licence, setLicence] = useState("");
  const [experience, setExperience] = useState("");
  const [status, setStatus] = useState("Active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (editingInstructor) {
      setName(editingInstructor.name || "");
      setPhone(editingInstructor.phone || "");
      setLicence(editingInstructor.licence || "");
      setExperience(editingInstructor.experience || "");
      setStatus(editingInstructor.status || "Active");
    } else {
      setName("");
      setPhone("");
      setLicence("");
      setExperience("");
      setStatus("Active");
    }

    setError("");
  }, [editingInstructor]);

  async function handleSave() {
    if (
      !name.trim() ||
      !phone.trim() ||
      !licence.trim() ||
      !experience.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await onSave({
        id: editingInstructor?.id,
        name: name.trim(),
        phone: phone.trim(),
        licence: licence.trim(),
        experience: experience.trim(),
        status,
      });

      if (!editingInstructor) {
        setName("");
        setPhone("");
        setLicence("");
        setExperience("");
        setStatus("Active");
      }
    } catch (err) {
      console.error("INSTRUCTOR FORM ERROR:", err);
      setError("Could not save instructor. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box>
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{ mb: 3 }}
      >
        {editingInstructor ? (
          <EditIcon color="primary" />
        ) : (
          <PersonAddAlt1Icon color="primary" />
        )}

        <Typography
          variant="h6"
          fontWeight={800}
          color="#172b4d"
        >
          {editingInstructor ? "Edit Instructor" : "New Instructor"}
        </Typography>
      </Stack>

      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 3 }}
      >
        {editingInstructor
          ? "Update the instructor's information below."
          : "Enter the instructor's details to add them to your driving school."}
      </Typography>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
          },
          gap: 2.5,
        }}
      >
        <TextField
          fullWidth
          required
          label="Instructor name"
          placeholder="Enter full name"
          value={name}
          onChange={event => setName(event.target.value)}
        />

        <TextField
          fullWidth
          required
          label="Phone number"
          placeholder="e.g. 0721234567"
          value={phone}
          onChange={event => setPhone(event.target.value)}
        />

        <TextField
          fullWidth
          required
          label="Driving licence"
          placeholder="e.g. Code 10"
          value={licence}
          onChange={event => setLicence(event.target.value)}
        />

        <TextField
          fullWidth
          required
          label="Experience"
          placeholder="e.g. 5 years"
          value={experience}
          onChange={event => setExperience(event.target.value)}
        />

        <TextField
          select
          fullWidth
          label="Instructor status"
          value={status}
          onChange={event => setStatus(event.target.value)}
        >
          <MenuItem value="Active">Active</MenuItem>
          <MenuItem value="Inactive">Inactive</MenuItem>
        </TextField>
      </Box>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="flex-end"
        spacing={1.5}
        sx={{ mt: 3 }}
      >
        <Button
          variant="contained"
          onClick={() => void handleSave()}
          disabled={saving}
          startIcon={
            saving
              ? <CircularProgress size={17} color="inherit" />
              : <SaveIcon />
          }
          sx={{
            bgcolor: "#173b70",
            borderRadius: 2,
            px: 3,
            py: 1.2,
            "&:hover": {
              bgcolor: "#102c55",
            },
          }}
        >
          {saving
            ? "Saving..."
            : editingInstructor
              ? "Update Instructor"
              : "Save Instructor"}
        </Button>
      </Stack>
    </Box>
  );
}

export default InstructorForm;