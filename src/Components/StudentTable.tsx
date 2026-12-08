
import { useState } from "react";

import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
  IconButton,
  Chip,
  TextField,
  Box,
  InputAdornment,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

import type { Student } from "../types/Student";

export type StudentView = "all" | "learners" | "licences";

interface StudentTableProps {
  students: Student[];
  view?: StudentView;
  onView: (student: Student) => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

export default function StudentTable({
  students,
  view = "all",
  onView,
  onEdit,
  onDelete,
}: StudentTableProps) {
  const [search, setSearch] = useState("");

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const studentsForView = students.filter((student) => {
    if (view === "learners") {
      return (
        (student.learnerStatus || "Not Applicable") !==
        "Not Applicable"
      );
    }

    if (view === "licences") {
      return (
        (student.licenceStatus || "Not Applicable") !==
        "Not Applicable"
      );
    }

    return true;
  });

  const filteredStudents = studentsForView.filter((student) => {
    const value = search.toLowerCase();

    return (
      (student.studentNo || "").toLowerCase().includes(value) ||
      (student.fullname || "").toLowerCase().includes(value) ||
      (student.phone || "").toLowerCase().includes(value) ||
      (student.learnerNumber || "").toLowerCase().includes(value) ||
      (student.learnerCode || "").toLowerCase().includes(value) ||
      (student.learnerStatus || "").toLowerCase().includes(value) ||
      (student.licenceCode || "").toLowerCase().includes(value) ||
      (student.licenceStatus || "").toLowerCase().includes(value) ||
      (student.status || "").toLowerCase().includes(value)
    );
  });

  const getStatusColor = (
    status: string
  ): "success" | "warning" | "error" | "default" => {
    switch (status) {
      case "Active":
      case "Complete":
        return "success";
      case "Inactive":
        return "error";
      default:
        return "default";
    }
  };

  const getEmptyMessage = () => {
    if (view === "learners") return "No learners found.";
    if (view === "licences") return "No licence students found.";
    return "No students found.";
  };

  const columnWidths =
    view === "all"
      ? ["9%", "13%", "10%", "9%", "8%", "12%", "8%", "11%", "8%", "12%"]
      : view === "learners"
        ? ["13%", "20%", "14%", "13%", "12%", "15%", "13%"]
        : ["14%", "23%", "15%", "16%", "17%", "15%"];

  const columnCount =
    view === "all" ? 10 : view === "learners" ? 7 : 6;

  const cellStyle = {
    px: isMobile ? 0.7 : 1,
    py: 1.5,
    fontSize: { xs: 10, md: 12 },
    color: "#25344A",
    whiteSpace: "normal" as const,
    overflowWrap: "anywhere" as const,
    verticalAlign: "middle" as const,
  };

  const headerStyle = {
    ...cellStyle,
    backgroundColor: "#F5F7FB",
    color: "#52627A",
    fontWeight: 800,
    fontSize: { xs: 9, md: 11 },
    lineHeight: 1.4,
    textAlign: "left" as const,
    overflowWrap: "normal" as const,
    wordBreak: "normal" as const,
    whiteSpace: "normal" as const,
    verticalAlign: "middle" as const,
  };

  const HeaderText = ({ first, second }: {
    first: string;
    second?: string;
  }) => (
    <Box component="span" sx={{ display: "inline-block" }}>
      {first}
      {second && (
        <>
          <br />
          {second}
        </>
      )}
    </Box>
  );

  return (
    <>
      <Box sx={{ mb: 2 }}>
        <TextField
          fullWidth
          size="small"
          label={
            view === "learners"
              ? "Search Learners"
              : view === "licences"
                ? "Search Licence Students"
                : "Search Students"
          }
          placeholder="Search by student number, name, phone, learner number or licence code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Paper
        elevation={0}
        sx={{
          width: "100%",
          minWidth: 0,
          border: "1px solid #E5EAF2",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <TableContainer
          sx={{
            width: "100%",
            maxWidth: "100%",
            overflowX: isMobile ? "auto" : "hidden",
          }}
        >
          <Table
            size="small"
            sx={{
              width: "100%",
              minWidth: isMobile ? 750 : 0,
              tableLayout: "fixed",
              borderCollapse: "collapse",
              "& .MuiTableCell-root": {
                borderBottom: "1px solid #E5EAF2",
              },
            }}
          >
            <colgroup>
              {columnWidths.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>

            <TableHead>
              <TableRow>
                <TableCell sx={headerStyle}>
                  <HeaderText first="Student" second="No" />
                </TableCell>

                <TableCell sx={headerStyle}>
                  <HeaderText first="Full" second="Name" />
                </TableCell>

                <TableCell sx={headerStyle}>
                  Phone
                </TableCell>

                {(view === "all" || view === "learners") && (
                  <>
                    <TableCell sx={headerStyle}>
                      <HeaderText first="Learner" second="No" />
                    </TableCell>

                    <TableCell sx={headerStyle}>
                      <HeaderText first="Learner" second="Code" />
                    </TableCell>

                    <TableCell sx={headerStyle}>
                      <HeaderText first="Learner" second="Status" />
                    </TableCell>
                  </>
                )}

                {(view === "all" || view === "licences") && (
                  <>
                    <TableCell sx={headerStyle}>
                      <HeaderText first="Licence" second="Code" />
                    </TableCell>

                    <TableCell sx={headerStyle}>
                      <HeaderText first="Licence" second="Status" />
                    </TableCell>
                  </>
                )}

                {view === "all" && (
                  <TableCell sx={headerStyle}>
                    Status
                  </TableCell>
                )}

                <TableCell
                  align="center"
                  sx={{
                    ...headerStyle,
                    textAlign: "center",
                  }}
                >
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredStudents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columnCount} align="center" sx={{ py: 5 }}>
                    {getEmptyMessage()}
                  </TableCell>
                </TableRow>
              ) : (
                filteredStudents.map((student) => (
                  <TableRow
                    key={student.id}
                    hover
                    sx={{
                      "&:hover": {
                        backgroundColor: "#F8FAFD",
                      },
                    }}
                  >
                    <TableCell sx={cellStyle}>
                      {student.studentNo || "-"}
                    </TableCell>

                    <TableCell
                      sx={{
                        ...cellStyle,
                        fontWeight: 600,
                      }}
                    >
                      {student.fullname || "-"}
                    </TableCell>

                    <TableCell sx={cellStyle}>
                      {student.phone || "-"}
                    </TableCell>

                    {(view === "all" || view === "learners") && (
                      <>
                        <TableCell sx={cellStyle}>
                          {student.learnerNumber || "-"}
                        </TableCell>

                        <TableCell sx={cellStyle}>
                          {student.learnerCode || "-"}
                        </TableCell>

                        <TableCell sx={cellStyle}>
                          <Chip
                            label={student.learnerStatus || "Not Applicable"}
                            color={getStatusColor(
                              student.learnerStatus || "Not Applicable"
                            )}
                            size="small"
                            sx={{ maxWidth: "100%", fontSize: 10 }}
                          />
                        </TableCell>
                      </>
                    )}

                    {(view === "all" || view === "licences") && (
                      <>
                        <TableCell sx={cellStyle}>
                          {student.licenceCode || "-"}
                        </TableCell>

                        <TableCell sx={cellStyle}>
                          <Chip
                            label={student.licenceStatus || "Not Applicable"}
                            color={getStatusColor(
                              student.licenceStatus || "Not Applicable"
                            )}
                            size="small"
                            sx={{ maxWidth: "100%", fontSize: 10 }}
                          />
                        </TableCell>
                      </>
                    )}

                    {view === "all" && (
                      <TableCell sx={cellStyle}>
                        <Chip
                          label={student.status || "Active"}
                          color={
                            student.status === "Active"
                              ? "success"
                              : "default"
                          }
                          size="small"
                        />
                      </TableCell>
                    )}

                    <TableCell
                      align="center"
                      sx={{
                        ...cellStyle,
                        px: 0.2,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          flexWrap: "nowrap",
                          gap: 0,
                        }}
                      >
                        <IconButton
                          color="info"
                          size="small"
                          onClick={() => onView(student)}
                          title="View Student"
                          sx={{ p: 0.5 }}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>

                        <IconButton
                          color="primary"
                          size="small"
                          onClick={() => onEdit(student)}
                          title="Edit Student"
                          sx={{ p: 0.5 }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>

                        <IconButton
                          color="error"
                          size="small"
                          onClick={() => onDelete(student)}
                          title="Delete Student"
                          sx={{ p: 0.5 }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Box>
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