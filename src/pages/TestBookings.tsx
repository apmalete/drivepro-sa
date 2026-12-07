
import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  IconButton,
  Tooltip,
  useMediaQuery,
  useTheme,
  Divider,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import EventNoteIcon from "@mui/icons-material/EventNote";
import RefreshIcon from "@mui/icons-material/Refresh";
import SchoolIcon from "@mui/icons-material/School";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PendingActionsIcon from "@mui/icons-material/PendingActions";

import api from "../services/api";

// =====================================================
// TYPES
// =====================================================

type Student = {
  id?: number;
  fullname: string;
};

type TestBooking = {
  id?: number;
  student_id: number;
  student_name: string;
  test_type: string;
  booking_date: string;
  booking_time: string;
  test_centre: string;
  booking_reference: string;
  status: string;
  reminder_sent?: number;
  day_reminder_sent?: number;
  school_id?: number;
};

// =====================================================
// GET LOGGED-IN USER SCHOOL
// =====================================================

const getSchoolId = (): number => {
  try {
    const userData = localStorage.getItem("user");

    if (!userData) return 1;

    const user = JSON.parse(userData);

    return Number(user?.school_id || 1);
  } catch (error) {
    console.error("ERROR READING USER SCHOOL:", error);
    return 1;
  }
};

// =====================================================
// EMPTY FORM
// =====================================================

const emptyBooking: TestBooking = {
  student_id: 0,
  student_name: "",
  test_type: "Learner's Licence",
  booking_date: "",
  booking_time: "",
  test_centre: "",
  booking_reference: "",
  status: "Pending",
};

// =====================================================
// STYLING
// =====================================================

const surface = {
  borderRadius: 3,
  border: "1px solid #e5eaf2",
  boxShadow: "0 3px 15px rgba(20,40,80,0.04)",
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "Confirmed":
      return "success" as const;
    case "Completed":
      return "info" as const;
    case "Cancelled":
      return "error" as const;
    default:
      return "warning" as const;
  }
};

// =====================================================
// COMPONENT
// =====================================================

function TestBookings() {
  const theme = useTheme();

  // Switch to booking cards when the available width is limited.
  const compactLayout = useMediaQuery(
    theme.breakpoints.down("lg")
  );

  const [bookings, setBookings] = useState<TestBooking[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] =
    useState<TestBooking | null>(null);

  const [formData, setFormData] =
    useState<TestBooking>({ ...emptyBooking });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // ===================================================
  // LOAD DATA
  // ===================================================

  useEffect(() => {
    void loadBookings();
    void loadStudents();
  }, []);

  // ===================================================
  // LOAD TEST BOOKINGS
  // ===================================================

  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      const schoolId = getSchoolId();

      const response = await api.get("/test-bookings", {
        params: {
          school_id: schoolId,
        },
      });

      setBookings(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (error) {
      console.error("Error loading test bookings:", error);
      setError("Could not load test bookings.");
    } finally {
      setLoading(false);
    }
  }

  // ===================================================
  // LOAD STUDENTS
  // ===================================================

  async function loadStudents() {
    try {
      const schoolId = getSchoolId();

      const response = await api.get("/students", {
        params: {
          school_id: schoolId,
        },
      });

      setStudents(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (error) {
      console.error("Error loading students:", error);
      setError("Could not load students.");
    }
  }

  // ===================================================
  // OPEN NEW BOOKING
  // ===================================================

  function handleAddBooking() {
    setSelectedBooking(null);
    setFormData({ ...emptyBooking });
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  // ===================================================
  // EDIT BOOKING
  // ===================================================

  function handleEditBooking(booking: TestBooking) {
    setSelectedBooking(booking);
    setFormData({ ...booking });
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  // ===================================================
  // CLOSE FORM
  // ===================================================

  function handleCloseForm() {
    if (saving) return;

    setFormOpen(false);
    setSelectedBooking(null);
    setFormData({ ...emptyBooking });
  }

  // ===================================================
  // FORM CHANGE
  // ===================================================

  function handleChange(
    field: keyof TestBooking,
    value: string | number
  ) {
    if (field === "student_id") {
      const student = students.find(
        item => Number(item.id) === Number(value)
      );

      setFormData(previous => ({
        ...previous,
        student_id: Number(value),
        student_name: student?.fullname || "",
      }));

      return;
    }

    setFormData(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  // ===================================================
  // SAVE BOOKING
  // ===================================================

  async function handleSaveBooking() {
    if (!formData.student_id) {
      setError("Please select a student.");
      return;
    }

    if (!formData.test_type) {
      setError("Please select the test type.");
      return;
    }

    if (!formData.booking_date) {
      setError("Please select the test date.");
      return;
    }

    if (!formData.booking_time) {
      setError("Please select the test time.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const schoolId = getSchoolId();

      const bookingData = {
        student_id: formData.student_id,
        student_name: formData.student_name,
        test_type: formData.test_type,
        booking_date: formData.booking_date,
        booking_time: formData.booking_time,
        test_centre: formData.test_centre,
        booking_reference: formData.booking_reference,
        status: formData.status,
        school_id: schoolId,
      };

      if (selectedBooking?.id) {
        await api.put(
          `/test-bookings/${selectedBooking.id}`,
          bookingData
        );

        setNotice("Test booking updated successfully.");
      } else {
        await api.post("/test-bookings", bookingData);

        setNotice("Test booking added successfully.");
      }

      setFormOpen(false);
      setSelectedBooking(null);
      setFormData({ ...emptyBooking });

      await loadBookings();
    } catch (error: any) {
      console.error("Error saving test booking:", error);

      setError(
        error?.response?.data?.message ||
        "Failed to save test booking."
      );
    } finally {
      setSaving(false);
    }
  }

  // ===================================================
  // UPDATE STATUS
  // ===================================================

  async function handleStatusChange(
    booking: TestBooking,
    status: string
  ) {
    setError("");
    setNotice("");

    try {
      await api.patch(
        `/test-bookings/${booking.id}/status`,
        {
          status,
          school_id: getSchoolId(),
        }
      );

      setNotice("Booking status updated successfully.");

      await loadBookings();
    } catch (error) {
      console.error("Error updating booking status:", error);
      setError("Failed to update booking status.");
    }
  }

  // ===================================================
  // DELETE BOOKING
  // ===================================================

  async function handleDeleteBooking(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this test booking?"
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await api.delete(`/test-bookings/${id}`, {
        params: {
          school_id: getSchoolId(),
        },
      });

      setNotice("Test booking deleted successfully.");

      await loadBookings();
    } catch (error) {
      console.error("Error deleting test booking:", error);
      setError("Failed to delete test booking.");
    }
  }

  // ===================================================
  // FORMAT DATE
  // ===================================================

  function formatDate(date: string) {
    if (!date) return "";

    const parts = date.split("-");

    if (parts.length !== 3) return date;

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  // ===================================================
  // SUMMARY
  // ===================================================

  const totalBookings = bookings.length;

  const pendingBookings = bookings.filter(
    booking => booking.status === "Pending"
  ).length;

  const confirmedBookings = bookings.filter(
    booking => booking.status === "Confirmed"
  ).length;

  const completedBookings = bookings.filter(
    booking => booking.status === "Completed"
  ).length;

  const cancelledBookings = bookings.filter(
    booking => booking.status === "Cancelled"
  ).length;

  // ===================================================
  // STATUS CONTROL
  // ===================================================

  function StatusControl({
    booking,
  }: {
    booking: TestBooking;
  }) {
    return (
      <Stack spacing={0.8} sx={{ minWidth: 0 }}>
        <Chip
          label={booking.status || "Pending"}
          color={getStatusColor(booking.status)}
          size="small"
          sx={{
            fontWeight: 700,
            width: "fit-content",
          }}
        />

        <TextField
          select
          size="small"
          fullWidth
          value={booking.status || "Pending"}
          onChange={event =>
            void handleStatusChange(
              booking,
              event.target.value
            )
          }
          sx={{
            minWidth: 0,
            "& .MuiSelect-select": {
              py: 0.8,
              fontSize: 13,
            },
          }}
        >
          <MenuItem value="Pending">Pending</MenuItem>
          <MenuItem value="Confirmed">Confirmed</MenuItem>
          <MenuItem value="Completed">Completed</MenuItem>
          <MenuItem value="Cancelled">Cancelled</MenuItem>
        </TextField>
      </Stack>
    );
  }

  // ===================================================
  // BOOKING ACTIONS
  // ===================================================

  function BookingActions({
    booking,
  }: {
    booking: TestBooking;
  }) {
    return (
      <Stack
        direction="row"
        spacing={0.5}
        alignItems="center"
        justifyContent="flex-start"
      >
        <Tooltip title="Edit booking">
          <IconButton
            size="small"
            color="primary"
            onClick={() => handleEditBooking(booking)}
            sx={{
              border: "1px solid #c8d8ed",
              borderRadius: 1.5,
            }}
          >
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title="Delete booking">
          <IconButton
            size="small"
            color="error"
            onClick={() =>
              booking.id !== undefined &&
              void handleDeleteBooking(booking.id)
            }
            sx={{
              border: "1px solid #f0caca",
              borderRadius: 1.5,
            }}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    );
  }

  // ===================================================
  // PAGE
  // ===================================================

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f4f7fb",
        p: {
          xs: 1.5,
          sm: 2,
          md: 3,
        },
        boxSizing: "border-box",
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        overflowX: "hidden",
      }}
    >
      <Box
        sx={{
          maxWidth: 1600,
          width: "100%",
          mx: "auto",
          minWidth: 0,
        }}
      >
        {/* PAGE HEADER */}

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: {
              xs: "flex-start",
              md: "center",
            },
            flexDirection: {
              xs: "column",
              md: "row",
            },
            flexWrap: "wrap",
            gap: 2,
            mb: 3,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h4"
              fontWeight={800}
              color="#172b4d"
              sx={{
                fontSize: {
                  xs: "1.7rem",
                  md: "2.1rem",
                },
              }}
            >
              Test Bookings
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ mt: 0.8 }}
            >
              Manage learner's licence and driving licence test appointments.
            </Typography>
          </Box>

          <Stack
            direction="row"
            spacing={1}
            sx={{
              width: {
                xs: "100%",
                md: "auto",
              },
            }}
          >
            <Button
              fullWidth={compactLayout}
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => void loadBookings()}
              disabled={loading}
              sx={{
                borderRadius: 2,
                px: 2,
                whiteSpace: "nowrap",
              }}
            >
              Refresh
            </Button>

            <Button
              fullWidth={compactLayout}
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddBooking}
              sx={{
                bgcolor: "#173b70",
                borderRadius: 2,
                px: 2,
                whiteSpace: "nowrap",
                "&:hover": {
                  bgcolor: "#102c55",
                },
              }}
            >
              New Booking
            </Button>
          </Stack>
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

        {/* SUMMARY CARDS */}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr 1fr",
              md: "repeat(4, minmax(0, 1fr))",
            },
            gap: {
              xs: 1.2,
              md: 2,
            },
            mb: 3,
          }}
        >
          {[
            {
              label: "Total bookings",
              value: totalBookings,
              color: "#173b70",
              icon: <EventNoteIcon />,
            },
            {
              label: "Pending",
              value: pendingBookings,
              color: "#b7791f",
              icon: <PendingActionsIcon />,
            },
            {
              label: "Confirmed",
              value: confirmedBookings,
              color: "#16834b",
              icon: <CheckCircleIcon />,
            },
            {
              label: "Completed",
              value: completedBookings,
              color: "#2563a6",
              icon: <SchoolIcon />,
            },
          ].map(item => (
            <Paper
              key={item.label}
              sx={{
                ...surface,
                p: {
                  xs: 1.5,
                  md: 2.5,
                },
                minWidth: 0,
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={1}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      fontSize: {
                        xs: 11,
                        sm: 13,
                      },
                    }}
                  >
                    {item.label}
                  </Typography>

                  <Typography
                    variant="h4"
                    fontWeight={800}
                    sx={{
                      color: item.color,
                      mt: 1,
                      fontSize: {
                        xs: "1.6rem",
                        md: "2.1rem",
                      },
                    }}
                  >
                    {item.value}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    width: {
                      xs: 34,
                      md: 44,
                    },
                    height: {
                      xs: 34,
                      md: 44,
                    },
                    borderRadius: 2,
                    bgcolor: `${item.color}15`,
                    color: item.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </Box>
              </Stack>
            </Paper>
          ))}
        </Box>

        {/* BOOKING OVERVIEW */}

        <Paper
          sx={{
            ...surface,
            p: {
              xs: 2,
              md: 2.5,
            },
            mb: 3,
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
          >
            <EventNoteIcon color="primary" />

            <Typography
              fontWeight={700}
              color="#172b4d"
            >
              Booking overview
            </Typography>
          </Stack>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1 }}
          >
            Track student test appointments and monitor their booking status.
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            flexWrap="wrap"
            sx={{ mt: 2, rowGap: 1 }}
          >
            <Chip
              label={`${pendingBookings} pending`}
              color="warning"
              size="small"
            />

            <Chip
              label={`${confirmedBookings} confirmed`}
              color="success"
              size="small"
            />

            <Chip
              label={`${completedBookings} completed`}
              color="info"
              size="small"
            />

            <Chip
              label={`${cancelledBookings} cancelled`}
              color="error"
              size="small"
            />
          </Stack>
        </Paper>

        {/* BOOKING LIST */}

        <Paper
          sx={{
            ...surface,
            overflow: "hidden",
            width: "100%",
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              p: 2.5,
              borderBottom: "1px solid #e8edf4",
            }}
          >
            <Typography
              variant="h6"
              fontWeight={800}
              color="#172b4d"
            >
              Test booking list
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              {totalBookings} booking(s) recorded
            </Typography>
          </Box>

          {loading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                p: 7,
              }}
            >
              <CircularProgress />
            </Box>
          ) : bookings.length === 0 ? (
            <Box
              sx={{
                textAlign: "center",
                p: 7,
              }}
            >
              <EventNoteIcon
                sx={{
                  fontSize: 42,
                  color: "#94a3b8",
                }}
              />

              <Typography
                fontWeight={700}
                sx={{ mt: 2 }}
              >
                No test bookings found
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 1 }}
              >
                Create a new test booking to get started.
              </Typography>

              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddBooking}
                sx={{
                  mt: 2,
                  bgcolor: "#173b70",
                }}
              >
                New Test Booking
              </Button>
            </Box>
          ) : compactLayout ? (

            /* =====================================
               RESPONSIVE BOOKING CARDS
            ====================================== */

            <Stack spacing={1.5} sx={{ p: 2 }}>
              {bookings.map(booking => (
                <Paper
                  key={booking.id}
                  elevation={0}
                  sx={{
                    border: "1px solid #e5eaf2",
                    borderRadius: 2.5,
                    p: 2,
                    minWidth: 0,
                    bgcolor: "#fff",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    spacing={1}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        fontWeight={800}
                        color="#172b4d"
                        sx={{
                          overflowWrap: "anywhere",
                        }}
                      >
                        {booking.student_name || "Student"}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Booking #{booking.id}
                      </Typography>
                    </Box>

                    <Chip
                      label={booking.status || "Pending"}
                      color={getStatusColor(booking.status)}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    />
                  </Stack>

                  <Divider sx={{ my: 1.5 }} />

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr 1fr",
                        sm: "repeat(3, minmax(0, 1fr))",
                      },
                      gap: 2,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Test type
                      </Typography>

                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {booking.test_type}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Date
                      </Typography>

                      <Typography variant="body2" fontWeight={600}>
                        {formatDate(booking.booking_date)}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Time
                      </Typography>

                      <Typography variant="body2" fontWeight={600}>
                        {booking.booking_time}
                      </Typography>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Test centre
                      </Typography>

                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {booking.test_centre || "—"}
                      </Typography>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Reference
                      </Typography>

                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {booking.booking_reference || "—"}
                      </Typography>
                    </Box>
                  </Box>

                  <Divider sx={{ my: 1.5 }} />

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        sm: "1fr auto",
                      },
                      gap: 1.5,
                      alignItems: "center",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ mb: 0.5, display: "block" }}
                      >
                        Update status
                      </Typography>

                      <StatusControl booking={booking} />
                    </Box>

                    <Stack
                      direction="row"
                      spacing={1}
                      justifyContent="flex-end"
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<EditIcon />}
                        onClick={() => handleEditBooking(booking)}
                      >
                        Edit
                      </Button>

                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        startIcon={<DeleteIcon />}
                        onClick={() =>
                          booking.id !== undefined &&
                          void handleDeleteBooking(booking.id)
                        }
                      >
                        Delete
                      </Button>
                    </Stack>
                  </Box>
                </Paper>
              ))}
            </Stack>
          ) : (

            /* =====================================
               DESKTOP TABLE - FITS AVAILABLE WIDTH
            ====================================== */

            <TableContainer
              sx={{
                width: "100%",
                maxWidth: "100%",
                overflowX: "hidden",
              }}
            >
              <Table
                size="small"
                sx={{
                  width: "100%",
                  tableLayout: "fixed",
                  "& th": {
                    fontWeight: 800,
                    color: "#52627a",
                    fontSize: 11,
                    textTransform: "uppercase",
                    bgcolor: "#f7f9fc",
                    py: 1.8,
                    px: 1,
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                  },
                  "& td": {
                    py: 1.5,
                    px: 1,
                    verticalAlign: "middle",
                    fontSize: 12,
                    overflowWrap: "anywhere",
                    minWidth: 0,
                  },
                }}
              >
                <colgroup>
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "16%" }} />
                </colgroup>

                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>Test type</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Time</TableCell>
                    <TableCell>Test centre</TableCell>
                    <TableCell>Reference</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {bookings.map(booking => (
                    <TableRow key={booking.id} hover>
                      <TableCell>
                        <Typography
                          fontWeight={700}
                          sx={{
                            fontSize: 12,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {booking.student_name}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          #{booking.id}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        {booking.test_type}
                      </TableCell>

                      <TableCell>
                        {formatDate(booking.booking_date)}
                      </TableCell>

                      <TableCell>
                        {booking.booking_time}
                      </TableCell>

                      <TableCell>
                        {booking.test_centre || "—"}
                      </TableCell>

                      <TableCell>
                        {booking.booking_reference || "—"}
                      </TableCell>

                      <TableCell>
                        <StatusControl booking={booking} />
                      </TableCell>

                      <TableCell>
                        <BookingActions booking={booking} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Box>

      {/* ==========================================
          BOOKING FORM DIALOG
      =========================================== */}

      <Dialog
        open={formOpen}
        onClose={handleCloseForm}
        fullWidth
        maxWidth="md"
        fullScreen={useMediaQuery(theme.breakpoints.down("sm"))}
        PaperProps={{
          sx: {
            borderRadius: {
              xs: 0,
              sm: 3,
            },
            overflow: "hidden",
          },
        }}
      >
        <DialogTitle
          sx={{
            bgcolor: "#173b70",
            color: "white",
            py: 2.5,
          }}
        >
          <Typography
            variant="h6"
            fontWeight={800}
          >
            {selectedBooking
              ? "Edit Test Booking"
              : "New Test Booking"}
          </Typography>

          <Typography
            variant="body2"
            sx={{ color: "#dbeafe" }}
          >
            Enter the student's driving licence test appointment details.
          </Typography>
        </DialogTitle>

        <DialogContent
          sx={{
            bgcolor: "#f7f9fc",
            pt: 3,
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "1fr 1fr",
              },
              gap: 2.5,
              pt: 1,
            }}
          >
            {error && (
              <Box sx={{ gridColumn: "1 / -1" }}>
                <Alert severity="error">
                  {error}
                </Alert>
              </Box>
            )}

            <TextField
              select
              fullWidth
              label="Student"
              value={formData.student_id || ""}
              onChange={event =>
                handleChange(
                  "student_id",
                  Number(event.target.value)
                )
              }
              sx={{
                gridColumn: "1 / -1",
              }}
            >
              <MenuItem value="">
                Select Student
              </MenuItem>

              {students.map(student => (
                <MenuItem
                  key={student.id}
                  value={student.id}
                >
                  {student.fullname}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              fullWidth
              label="Test Type"
              value={formData.test_type}
              onChange={event =>
                handleChange(
                  "test_type",
                  event.target.value
                )
              }
            >
              <MenuItem value="Learner's Licence">
                Learner's Licence
              </MenuItem>

              <MenuItem value="Driving Licence">
                Driving Licence
              </MenuItem>
            </TextField>

            <TextField
              select
              fullWidth
              label="Status"
              value={formData.status}
              onChange={event =>
                handleChange(
                  "status",
                  event.target.value
                )
              }
            >
              <MenuItem value="Pending">Pending</MenuItem>
              <MenuItem value="Confirmed">Confirmed</MenuItem>
              <MenuItem value="Completed">Completed</MenuItem>
              <MenuItem value="Cancelled">Cancelled</MenuItem>
            </TextField>

            <TextField
              fullWidth
              type="date"
              label="Test Date"
              value={formData.booking_date}
              onChange={event =>
                handleChange(
                  "booking_date",
                  event.target.value
                )
              }
              InputLabelProps={{
                shrink: true,
              }}
            />

            <TextField
              fullWidth
              type="time"
              label="Test Time"
              value={formData.booking_time}
              onChange={event =>
                handleChange(
                  "booking_time",
                  event.target.value
                )
              }
              InputLabelProps={{
                shrink: true,
              }}
            />

            <TextField
              fullWidth
              label="Test Centre"
              value={formData.test_centre}
              onChange={event =>
                handleChange(
                  "test_centre",
                  event.target.value
                )
              }
              placeholder="Example: Pretoria Test Centre"
              sx={{
                gridColumn: "1 / -1",
              }}
            />

            <TextField
              fullWidth
              label="Booking Reference"
              value={formData.booking_reference}
              onChange={event =>
                handleChange(
                  "booking_reference",
                  event.target.value
                )
              }
              placeholder="Optional"
              sx={{
                gridColumn: "1 / -1",
              }}
            />
          </Box>
        </DialogContent>

        <DialogActions
          sx={{
            bgcolor: "white",
            p: 2.5,
            borderTop: "1px solid #e8edf4",
          }}
        >
          <Button
            onClick={handleCloseForm}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={() => void handleSaveBooking()}
            disabled={saving}
            sx={{
              bgcolor: "#173b70",
              px: 3,
              "&:hover": {
                bgcolor: "#102c55",
              },
            }}
          >
            {saving
              ? "Saving..."
              : selectedBooking
                ? "Update Booking"
                : "Save Booking"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default TestBookings;
