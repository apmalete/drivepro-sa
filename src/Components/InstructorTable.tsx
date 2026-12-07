
import {
  Box,
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Tooltip,
} from "@mui/material";

import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import GroupsIcon from "@mui/icons-material/Groups";

type Instructor = {
  id?: number;
  name: string;
  phone: string;
  licence: string;
  experience: string;
  status?: string;
};

type InstructorTableProps = {
  instructors: Instructor[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
};

function InstructorTable({
  instructors,
  onEdit,
  onDelete,
}: InstructorTableProps) {
  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        overflowX: "hidden",
        border: "1px solid #e5eaf2",
        borderRadius: 3,
      }}
    >
      <Table
        size="small"
        sx={{
          width: "100%",
          tableLayout: "fixed",

          "& th": {
            bgcolor: "#f7f9fc",
            color: "#52627a",
            fontWeight: 800,
            fontSize: 11,
            textTransform: "uppercase",
            whiteSpace: "normal",
            py: 1.8,
            px: 1,
          },

          "& td": {
            py: 1.8,
            px: 1,
            borderBottom: "1px solid #e8edf4",
            fontSize: 13,
            overflowWrap: "anywhere",
          },

          "& tr:last-child td": {
            borderBottom: 0,
          },
        }}
      >
        <colgroup>
          <col style={{ width: "7%" }} />
          <col style={{ width: "16%" }} />
          <col style={{ width: "16%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "11%" }} />
          <col style={{ width: "24%" }} />
        </colgroup>

        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Name</TableCell>
            <TableCell>Phone</TableCell>
            <TableCell>Licence</TableCell>
            <TableCell>Experience</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Actions</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {instructors.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} align="center">
                <Box sx={{ py: 5 }}>
                  <GroupsIcon
                    sx={{ fontSize: 40, color: "#94a3b8" }}
                  />

                  <Typography fontWeight={700} sx={{ mt: 1 }}>
                    No instructors found
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Add an instructor to see them listed here.
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            instructors.map(instructor => (
              <TableRow key={instructor.id} hover>
                <TableCell>
                  {instructor.id ?? "—"}
                </TableCell>

                <TableCell>
                  <Typography
                    fontWeight={700}
                    color="#172b4d"
                    sx={{
                      fontSize: 13,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {instructor.name}
                  </Typography>
                </TableCell>

                <TableCell>
                  {instructor.phone || "—"}
                </TableCell>

                <TableCell>
                  {instructor.licence || "—"}
                </TableCell>

                <TableCell>
                  {instructor.experience || "—"}
                </TableCell>

                <TableCell>
                  <Chip
                    label={instructor.status || "Active"}
                    color={
                      (instructor.status || "Active").toLowerCase() === "active"
                        ? "success"
                        : "default"
                    }
                    size="small"
                    sx={{
                      fontWeight: 700,
                      height: 24,
                      fontSize: 11,
                    }}
                  />
                </TableCell>

                <TableCell align="center">
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: 0.5,
                      flexWrap: "wrap",
                    }}
                  >
                    <Tooltip title="Edit instructor">
                      <span>
                        <Button
                          variant="outlined"
                          color="primary"
                          size="small"
                          startIcon={<EditIcon />}
                          disabled={instructor.id === undefined}
                          onClick={() => {
                            if (instructor.id !== undefined) {
                              onEdit(instructor.id);
                            }
                          }}
                          sx={{
                            borderRadius: 2,
                            fontWeight: 700,
                            textTransform: "none",
                            minWidth: 0,
                            px: 1,
                            fontSize: 11,
                          }}
                        >
                          Edit
                        </Button>
                      </span>
                    </Tooltip>

                    <Tooltip title="Delete instructor">
                      <span>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          startIcon={<DeleteIcon />}
                          disabled={instructor.id === undefined}
                          onClick={() => {
                            if (instructor.id !== undefined) {
                              onDelete(instructor.id);
                            }
                          }}
                          sx={{
                            borderRadius: 2,
                            fontWeight: 700,
                            textTransform: "none",
                            minWidth: 0,
                            px: 1,
                            fontSize: 11,
                          }}
                        >
                          Delete
                        </Button>
                      </span>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default InstructorTable;
