
import { useEffect, useState } from "react";

import {
  Box,
  Paper,
  Typography,
  Button,
  Alert,
  CircularProgress,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";

import UserTable from "../Components/UserTable";
import UserForm from "../Components/UserForm";

import type { User } from "../Components/UserTable";

import {
  getUsers,
  addUser,
  updateUser,
  deleteUser,
} from "../services/userService";

const BLUE = "#1769E8";
const NAVY = "#102A50";

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");

  // LOAD USERS
  const loadUsers = async () => {
    try {
      setLoading(true);
      setLoadError("");

      const data = await getUsers();

      if (!Array.isArray(data)) {
        throw new Error(
          "The users API returned an unexpected response."
        );
      }

      setUsers(data);
      console.log("USERS LOADED:", data.length);
    } catch (error: any) {
      console.error(
        "ERROR LOADING USERS:",
        error.response?.data || error
      );

      setUsers([]);

      setLoadError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // ADD USER
  const handleAdd = () => {
    setSelectedUser(null);
    setSaveError("");
    setOpen(true);
  };

  // EDIT USER
  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setSaveError("");
    setOpen(true);
  };

  // DELETE USER
  const handleDelete = async (user: User) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${user.fullname}?`
    );

    if (!confirmDelete) return;

    try {
      await deleteUser(user.id);

      alert("User deleted successfully.");
      await loadUsers();
    } catch (error: any) {
      console.error(
        "ERROR DELETING USER:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete user."
      );
    }
  };

  // SAVE USER
  const handleSave = async (user: any) => {
    try {
      setSaveError("");

      if (user.id) {
        await updateUser(user.id, user);
        alert("User updated successfully.");
      } else {
        await addUser(user);
        alert("User added successfully.");
      }

      setOpen(false);
      setSelectedUser(null);

      await loadUsers();
    } catch (error: any) {
      console.error(
        "ERROR SAVING USER:",
        error.response?.data || error
      );

      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to save user.";

      setSaveError(message);
      alert(message);
    }
  };

  // PAGE CONTENT
  return (
    <Box
      sx={{
        minHeight: "100%",
        width: "100%",
        backgroundColor: "#F3F5F9",
        overflowX: "hidden",
        py: { xs: 2, sm: 3 },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: "1500px",
          mx: "auto",
          px: { xs: 2, sm: 3 },
          boxSizing: "border-box",
        }}
      >
        {/* PAGE TITLE */}

        <Box sx={{ mb: 3 }}>
          <Typography
            variant="h4"
            sx={{
              color: NAVY,
              fontWeight: 800,
              fontSize: {
                xs: "24px",
                sm: "30px",
              },
              display: "flex",
              alignItems: "center",
              gap: 1.5,
            }}
          >
            <PeopleRoundedIcon
              sx={{ color: BLUE, fontSize: 32 }}
            />
            User Management
          </Typography>

          <Typography
            sx={{
              color: "#718096",
              mt: 0.7,
              fontSize: "14px",
            }}
          >
            Manage system users, accounts and access roles.
          </Typography>
        </Box>

        {/* USER MANAGEMENT CARD */}

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3 },
            borderRadius: "16px",
            border: "1px solid #E5EAF1",
            boxShadow: "0 3px 12px rgba(16,42,80,0.06)",
            overflow: "hidden",
          }}
        >
          {/* ACTION BUTTONS */}

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              flexWrap: "wrap",
              mb: 3,
            }}
          >
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAdd}
              sx={{
                backgroundColor: BLUE,
                borderRadius: "9px",
                px: 2.5,
                py: 1.2,
                fontWeight: 700,
                textTransform: "none",
                "&:hover": {
                  backgroundColor: "#1255BD",
                },
              }}
            >
              Add User
            </Button>

            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadUsers}
              disabled={loading}
              sx={{
                borderRadius: "9px",
                px: 2.5,
                py: 1.2,
                fontWeight: 700,
                textTransform: "none",
              }}
            >
              Refresh Users
            </Button>
          </Box>

          {/* LOAD ERROR */}

          {loadError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              <strong>Unable to load users:</strong>{" "}
              {loadError}
            </Alert>
          )}

          {/* SAVE ERROR */}

          {saveError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              <strong>Unable to save user:</strong>{" "}
              {saveError}
            </Alert>
          )}

          {/* USER TABLE */}

          <Box
            sx={{
              width: "100%",
              minWidth: 0,
              overflowX: "auto",
            }}
          >
            {loading ? (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  minHeight: 200,
                }}
              >
                <CircularProgress />
              </Box>
            ) : (
              <UserTable
                users={users}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          </Box>
        </Paper>

        {/* USER FORM */}

        <UserForm
          open={open}
          user={selectedUser}
          onClose={() => {
            setOpen(false);
            setSelectedUser(null);
            setSaveError("");
          }}
          onSave={handleSave}
        />
      </Box>
    </Box>
  );
}
