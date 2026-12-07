
import { useEffect, useState } from "react";

import SearchBar from "../Components/SearchBar";
import VehicleForm from "../Components/VehicleForm";
import VehicleTable from "../Components/VehicleTable";

import {
  getVehicles,
  addVehicle,
  updateVehicle,
  deleteVehicle as deleteVehicleService,
  type Vehicle,
} from "../services/vehicleService";

import {
  Box,
  Paper,
  Typography,
  Alert,
} from "@mui/material";

import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";

function Vehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [search, setSearch] = useState("");

  const [editingVehicle, setEditingVehicle] =
    useState<Vehicle | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // LOAD VEHICLES
  useEffect(() => {
    void loadVehicles();
  }, []);

  async function loadVehicles() {
    try {
      const data = await getVehicles();

      console.log("VEHICLES RECEIVED:", data);

      setVehicles(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error("ERROR LOADING VEHICLES:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      setError(
        error.response?.data?.message ||
        "Could not load vehicles."
      );
    }
  }

  // SAVE VEHICLE
  async function saveVehicle(vehicle: Vehicle) {
    setError("");
    setNotice("");

    try {
      if (vehicle.id) {
        await updateVehicle(vehicle.id, vehicle);
        setNotice("Vehicle updated successfully!");
      } else {
        await addVehicle(vehicle);
        setNotice("Vehicle added successfully!");
      }

      setEditingVehicle(null);

      await loadVehicles();
    } catch (error: any) {
      console.error("SAVE VEHICLE ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      setError(
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to save vehicle."
      );
    }
  }

  // EDIT VEHICLE
  function editVehicle(id: number) {
    const vehicle = vehicles.find((v) => v.id === id);

    if (!vehicle) return;

    setEditingVehicle(vehicle);
  }

  // DELETE VEHICLE
  async function handleDeleteVehicle(id: number) {
    if (!window.confirm("Delete this vehicle?")) return;

    setError("");
    setNotice("");

    try {
      await deleteVehicleService(id);

      if (editingVehicle?.id === id) {
        setEditingVehicle(null);
      }

      setNotice("Vehicle deleted successfully.");

      await loadVehicles();
    } catch (error: any) {
      console.error("DELETE VEHICLE ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      setError(
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Delete failed."
      );
    }
  }

  // SEARCH VEHICLES
  const searchText = search.trim().toLowerCase();

  const filteredVehicles = vehicles.filter((vehicle) => {
    return (
      (vehicle.registration || "").toLowerCase().includes(searchText) ||
      (vehicle.make || "").toLowerCase().includes(searchText) ||
      (vehicle.model || "").toLowerCase().includes(searchText)
    );
  });

  return (
    <Box
      sx={{
        minHeight: "100%",
        width: "100%",
        bgcolor: "#F4F7FB",
        py: { xs: 2, md: 3 },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 1600,
          mx: "auto",
          px: { xs: 2, md: 4 },
          boxSizing: "border-box",
        }}
      >
        {/* PAGE HEADER */}
        <Box sx={{ mb: 3 }}>
          <Typography
            variant="h4"
            sx={{
              color: "#172B4D",
              fontWeight: 800,
              fontSize: { xs: 25, md: 30 },
              display: "flex",
              alignItems: "center",
              gap: 1.5,
            }}
          >
            <DirectionsCarIcon
              sx={{ color: "#2864D7", fontSize: 32 }}
            />
            Vehicle Management
          </Typography>

          <Typography
            sx={{
              color: "#718096",
              mt: 0.8,
              fontSize: 14,
            }}
          >
            Manage your driving school vehicles and availability.
          </Typography>
        </Box>

        {/* ALERTS */}
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {notice && (
          <Alert
            severity="success"
            sx={{ mb: 2 }}
            onClose={() => setNotice("")}
          >
            {notice}
          </Alert>
        )}

        {/* SEARCH */}
        <Box sx={{ mb: 3 }}>
          <SearchBar
            search={search}
            setSearch={setSearch}
            placeholder="Search vehicle..."
          />
        </Box>

        {/* VEHICLE FORM */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            mb: 3,
            borderRadius: 3,
            border: "1px solid #E5EAF2",
            boxShadow: "0 3px 15px rgba(20,40,80,0.04)",
          }}
        >
          <Typography
            variant="h6"
            fontWeight={800}
            color="#172B4D"
            sx={{ mb: 2 }}
          >
            {editingVehicle ? "Edit Vehicle" : "Add Vehicle"}
          </Typography>

          <VehicleForm
            onSave={saveVehicle}
            editingVehicle={editingVehicle}
          />
        </Paper>

        {/* VEHICLE LIST */}
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            p: { xs: 1.5, md: 2.5 },
            borderRadius: 3,
            border: "1px solid #E5EAF2",
            boxShadow: "0 3px 15px rgba(20,40,80,0.04)",
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <Box sx={{ mb: 2 }}>
            <Typography
              variant="h6"
              fontWeight={800}
              color="#172B4D"
            >
              Vehicle List
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              {filteredVehicles.length} vehicle(s) found
            </Typography>
          </Box>

          <Box sx={{ width: "100%", overflowX: "auto" }}>
            <VehicleTable
              vehicles={filteredVehicles}
              onEdit={editVehicle}
              onDelete={handleDeleteVehicle}
            />
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}

export default Vehicles;
