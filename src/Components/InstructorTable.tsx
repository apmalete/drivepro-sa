
import {
  Box,
  Button,
  Chip,
  Card,
  CardContent,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Tooltip,
  Stack,
  useMediaQuery,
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
  const isMobile = useMediaQuery("(max-width:700px)");

  const getStatus = (status?: string) => status || "Active";

  const renderActions = (instructor: Instructor) => (
    <Stack direction="row" spacing={1} sx={{ width: "100%" }}>
      <Button
        fullWidth
        variant="outlined"
        color="primary"
        size="small"
        startIcon={<EditIcon />}
        disabled={instructor.id === undefined}
        onClick={() => {
          if (instructor.id !== undefined) onEdit(instructor.id);
        }}
        sx={{
          borderRadius: 2,
          fontWeight: 700,
          textTransform: "none",
          minWidth: 0,
          py: 1,
        }}
      >
        Edit
      </Button>

      <Button
        fullWidth
        variant="outlined"
        color="error"
        size="small"
        startIcon={<DeleteIcon />}
        disabled={instructor.id === undefined}
        onClick={() => {
          if (instructor.id !== undefined) onDelete(instructor.id);
        }}
        sx={{
          borderRadius: 2,
          fontWeight: 700,
          textTransform: "none",
          minWidth: 0,
          py: 1,
        }}
      >
        Delete
      </Button>
    </Stack>
  );

  if (instructors.length === 0) {
    return (
      <Box sx={{ py: 5, textAlign: "center" }}>
        <GroupsIcon sx={{ fontSize: 40, color: "#94a3b8" }} />
        <Typography fontWeight={700} sx={{ mt: 1 }}>
          No instructors found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Add an instructor to see them listed here.
        </Typography>
      </Box>
    );
  }

  // MOBILE VIEW: Individual instructor cards
  if (isMobile) {
    return (
      <Stack spacing={2} sx={{ width: "100%" }}>
        {instructors.map((instructor) => (
          <Card
            key={instructor.id}
            variant="outlined"
            sx={{
              width: "100%",
              borderRadius: 3,
              borderColor: "#e5eaf2",
              boxShadow: "0 2px 7px rgba(0,0,0,0.05)",
            }}
          >
            <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 1,
                  mb: 2,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    Instructor #{instructor.id ?? "—"}
                  </Typography>

                  <Typography
                    fontWeight={800}
                    color="#172b4d"
                    sx={{
                      fontSize: 17,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {instructor.name}
                  </Typography>
                </Box>

                <Chip
                  label={getStatus(instructor.status)}
                  color={
                    getStatus(instructor.status).toLowerCase() === "active"
                      ? "success"
                      : "default"
                  }
                  size="small"
                  sx={{ fontWeight: 700, flexShrink: 0 }}
                />
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 2,
                  mb: 2,
                }}
              >
                {[
                  ["Phone", instructor.phone || "—"],
                  ["Licence", instructor.licence || "—"],
                  ["Experience", instructor.experience || "—"],
                ].map(([label, value]) => (
                  <Box key={label} sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {label}
                    </Typography>
                    <Typography
                      fontSize={13}
                      fontWeight={700}
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      {value}
                    </Typography>
                  </Box>
                ))}
              </Box>

              <Box
                sx={{
                  borderTop: "1px solid #e8edf4",
                  pt: 1.5,
                }}
              >
                {renderActions(instructor)}
              </Box>
            </CardContent>
          </Card>
        ))}
      </Stack>
    );
  }

  // DESKTOP VIEW: Existing table
  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        width: "100%",
        maxWidth: "100%",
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
            overflowWrap: "anywhere",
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
          {instructors.map((instructor) => (
            <TableRow key={instructor.id} hover>
              <TableCell>{instructor.id ?? "—"}</TableCell>

              <TableCell>
                <Typography
                  fontWeight={700}
                  color="#172b4d"
                  sx={{ fontSize: 13, overflowWrap: "anywhere" }}
                >
                  {instructor.name}
                </Typography>
              </TableCell>

              <TableCell>{instructor.phone || "—"}</TableCell>
              <TableCell>{instructor.licence || "—"}</TableCell>
              <TableCell>{instructor.experience || "—"}</TableCell>

              <TableCell>
                <Chip
                  label={getStatus(instructor.status)}
                  color={
                    getStatus(instructor.status).toLowerCase() === "active"
                      ? "success"
                      : "default"
                  }
                  size="small"
                  sx={{ fontWeight: 700, height: 24, fontSize: 11 }}
                />
              </TableCell>

              <TableCell align="center">
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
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
                          if (instructor.id !== undefined) onEdit(instructor.id);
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
                          if (instructor.id !== undefined) onDelete(instructor.id);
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
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default InstructorTable;
