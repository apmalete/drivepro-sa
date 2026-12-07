
import { useState } from "react";

import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  IconButton,
  Chip,
  TextField,
  Box,
  InputAdornment,
  TableContainer,
} from "@mui/material";

import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import SearchIcon from "@mui/icons-material/Search";

export interface User {
  id: number;
  fullname: string;
  username: string;
  role: string;
}

interface UserTableProps {
  users: User[];
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

export default function UserTable({
  users,
  onEdit,
  onDelete,
}: UserTableProps) {
  const [search, setSearch] = useState("");

  const filteredUsers = users.filter((user) => {
    const value = search.trim().toLowerCase();

    return (
      String(user.fullname || "").toLowerCase().includes(value) ||
      String(user.username || "").toLowerCase().includes(value) ||
      String(user.role || "").toLowerCase().includes(value) ||
      String(user.id).includes(value)
    );
  });

  return (
    <>
      {/* SEARCH */}
      <Box sx={{ mb: 2.5, pt: 1, width: "100%" }}>
        <TextField
          fullWidth
          size="medium"
          label="Search Users"
          placeholder="Search by name, username or role..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: 2,
              backgroundColor: "#fff",
            },
          }}
        />
      </Box>

      {/* USER TABLE */}
      <Paper
        elevation={2}
        sx={{
          width: "100%",
          overflow: "hidden",
          borderRadius: 2,
        }}
      >
        <TableContainer
          sx={{
            width: "100%",
            overflowX: "hidden",
          }}
        >
          <Table
            size="medium"
            sx={{
              width: "100%",
              tableLayout: "fixed",
            }}
          >
            <TableHead>
              <TableRow sx={{ backgroundColor: "#102A50" }}>
                <TableCell sx={{
                  color: "#fff",
                  fontWeight: 700,
                  width: "9%",
                  px: 1,
                }}>
                  ID
                </TableCell>

                <TableCell sx={{
                  color: "#fff",
                  fontWeight: 700,
                  width: "27%",
                  px: 1,
                }}>
                  Full Name
                </TableCell>

                <TableCell sx={{
                  color: "#fff",
                  fontWeight: 700,
                  width: "23%",
                  px: 1,
                }}>
                  Username
                </TableCell>

                <TableCell sx={{
                  color: "#fff",
                  fontWeight: 700,
                  width: "17%",
                  px: 1,
                }}>
                  Role
                </TableCell>

                <TableCell
                  align="center"
                  sx={{
                    color: "#fff",
                    fontWeight: 700,
                    width: "24%",
                    px: 1,
                  }}
                >
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id} hover>
                    <TableCell sx={{ px: 1 }}>
                      {user.id}
                    </TableCell>

                    <TableCell
                      sx={{
                        px: 1,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {user.fullname}
                    </TableCell>

                    <TableCell
                      sx={{
                        px: 1,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {user.username}
                    </TableCell>

                    <TableCell sx={{ px: 1 }}>
                      <Chip
                        label={user.role}
                        color="primary"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>

                    <TableCell align="center" sx={{ px: 0.5 }}>
                      <IconButton
                        color="primary"
                        onClick={() => onEdit(user)}
                        title="Edit User"
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>

                      <IconButton
                        color="error"
                        onClick={() => onDelete(user)}
                        title="Delete User"
                        size="small"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </>
  );
}
