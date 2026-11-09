import { useEffect, useState } from "react";

import {
  Paper,
  Typography,
  Button,
  Box,
  Alert,
  CircularProgress,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";

import UserTable from "../Components/UserTable";
import UserForm from "../Components/UserForm";

import type { User } from "../Components/UserTable";

import {
  getUsers,
  addUser,
  updateUser,
  deleteUser,
} from "../services/userService";

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);

  const [open, setOpen] = useState(false);

  const [selectedUser, setSelectedUser] =
    useState<User | null>(null);

  const [loading, setLoading] = useState(false);

  const [loadError, setLoadError] = useState("");

  const [saveError, setSaveError] = useState("");

  // ==========================================
  // LOAD USERS
  // ==========================================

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

  // ==========================================
  // ADD USER
  // ==========================================

  const handleAdd = () => {
    setSelectedUser(null);
    setSaveError("");
    setOpen(true);
  };

  // ==========================================
  // EDIT USER
  // ==========================================

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setSaveError("");
    setOpen(true);
  };

  // ==========================================
  // DELETE USER
  // ==========================================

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

  // ==========================================
  // SAVE USER
  // ==========================================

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

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      <Paper
        sx={{
          p: {
            xs: 2,
            sm: 3,
          },
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* TITLE */}

        <Typography
          variant="h4"
          gutterBottom
          sx={{
            fontSize: {
              xs: "28px",
              sm: "32px",
            },
            lineHeight: 1.2,
            wordBreak: "break-word",
          }}
        >
          👥 User Management
        </Typography>

        {/* ACTION BUTTONS */}

        <Box
          sx={{
            display: "flex",
            gap: 2,
            alignItems: "center",
            flexWrap: "wrap",
            mb: 3,
          }}
        >
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAdd}
          >
            Add User
          </Button>

          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadUsers}
            disabled={loading}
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
            maxWidth: "100%",
            minWidth: 0,
          }}
        >
          {loading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                p: 4,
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
      </Paper>
    </Box>
  );
}