
import { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Button,
  Stack,
} from "@mui/material";

import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import SaveIcon from "@mui/icons-material/Save";

type Vehicle = {
  id?: number;
  registration: string;
  make: string;
  model: string;
  year: number;
  transmission: string;
  fuel: string;
  status?: string;
};

type VehicleFormProps = {
  onSave: (vehicle: Vehicle) => Promise<void>;
  editingVehicle: Vehicle | null;
};

function VehicleForm({ onSave, editingVehicle }: VehicleFormProps) {
  const [registration, setRegistration] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [transmission, setTransmission] = useState("Manual");
  const [fuel, setFuel] = useState("Petrol");
  const [status, setStatus] = useState("Available");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingVehicle) {
      setRegistration(editingVehicle.registration);
      setMake(editingVehicle.make);
      setModel(editingVehicle.model);
      setYear(String(editingVehicle.year));
      setTransmission(editingVehicle.transmission);
      setFuel(editingVehicle.fuel);
      setStatus(editingVehicle.status || "Available");
    } else {
      setRegistration("");
      setMake("");
      setModel("");
      setYear("");
      setTransmission("Manual");
      setFuel("Petrol");
      setStatus("Available");
    }
  }, [editingVehicle]);

  async function handleSave() {
    if (!registration.trim() || !make.trim() || !model.trim() || !year) {
      alert("Please complete all fields.");
      return;
    }

    const vehicleYear = Number(year);

    if (!Number.isInteger(vehicleYear) || vehicleYear < 1900 || vehicleYear > 2100) {
      alert("Please enter a valid vehicle year.");
      return;
    }

    setSaving(true);

    try {
      await onSave({
        id: editingVehicle?.id,
        registration: registration.trim(),
        make: make.trim(),
        model: model.trim(),
        year: vehicleYear,
        transmission,
        fuel,
        status,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Paper elevation={2} sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
        <DirectionsCarIcon sx={{ fontSize: 30, color: "#21449a" }} />
        <Typography variant="h5" fontWeight={700} color="#172b4d">
          {editingVehicle ? "Edit Vehicle" : "Add Vehicle"}
        </Typography>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
          gap: 2.5,
        }}
      >
        <TextField
          fullWidth
          label="Registration Number"
          value={registration}
          onChange={(e) => setRegistration(e.target.value)}
        />
        <TextField
          fullWidth
          label="Make"
          value={make}
          onChange={(e) => setMake(e.target.value)}
        />
        <TextField
          fullWidth
          label="Model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
        />
        <TextField
          fullWidth
          type="number"
          label="Year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" },
          gap: 2.5,
          mt: 2.5,
        }}
      >
        <TextField
          fullWidth
          select
          label="Transmission"
          value={transmission}
          onChange={(e) => setTransmission(e.target.value)}
        >
          <MenuItem value="Manual">Manual</MenuItem>
          <MenuItem value="Automatic">Automatic</MenuItem>
        </TextField>

        <TextField
          fullWidth
          select
          label="Fuel Type"
          value={fuel}
          onChange={(e) => setFuel(e.target.value)}
        >
          <MenuItem value="Petrol">Petrol</MenuItem>
          <MenuItem value="Diesel">Diesel</MenuItem>
        </TextField>

        <TextField
          fullWidth
          select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <MenuItem value="Available">Available</MenuItem>
          <MenuItem value="Maintenance">Maintenance</MenuItem>
          <MenuItem value="Out of Service">Out of Service</MenuItem>
        </TextField>
      </Box>

      <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3 }}>
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
          sx={{
            backgroundColor: "#2166e8",
            px: 4,
            py: 1.2,
            borderRadius: 2,
            fontWeight: 600,
            textTransform: "none",
            "&:hover": { backgroundColor: "#174eb8" },
          }}
        >
          {saving ? "Saving..." : editingVehicle ? "Update Vehicle" : "Save Vehicle"}
        </Button>
      </Stack>
    </Paper>
  );
}

export default VehicleForm;
