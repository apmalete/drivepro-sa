
import { useCallback, useEffect, useState } from "react";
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
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import {
  RefreshCw,
  CalendarDays,
  Phone,
  Mail,
  ClipboardList,
  CheckCircle2,
} from "lucide-react";

import api from "../services/api";

interface RequestedLesson {
  lesson_number?: number;
  requested_date?: string;
  requested_time?: string;
  date?: string;
  time?: string;
}

interface BookingRequest {
  id: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  requested_date: string;
  requested_time: string;
  preferred_instructor_id?: number | null;
  preferred_instructor_name: string | null;
  customer_notes: string | null;
  status: "Pending" | "Contacted" | "Rejected" | "Scheduled";
  lesson_id?: number | null;
  lesson_count: number;
  total_price: number;
  service_code?: string;
  service_name?: string;
  service_price?: number;
  lesson_schedule?: string | RequestedLesson[] | null;
  created_at: string;
}

interface Instructor {
  id: number;
  name: string;
  status?: string;
}

interface Vehicle {
  id: number;
  registration: string;
  make?: string;
  model?: string;
  status?: string;
}

interface SessionAssignment {
  instructorId: string;
  vehicleId: string;
  lessonDate: string;
  lessonTime: string;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

const getErrorMessage = (err: unknown, fallback: string) => {
  const error = err as ApiError;
  return error?.response?.data?.message || fallback;
};

const localDate = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const formatPrice = (price: number | null | undefined) =>
  `R${Number(price || 0).toFixed(2)}`;

const getRequestedLessons = (
  schedule: BookingRequest["lesson_schedule"]
): RequestedLesson[] => {
  if (!schedule) return [];

  if (Array.isArray(schedule)) return schedule;

  try {
    const parsed: unknown = JSON.parse(schedule);
    return Array.isArray(parsed) ? parsed as RequestedLesson[] : [];
  } catch {
    return [];
  }
};

const formatDate = (date?: string) => {
  if (!date) return "Not provided";

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

  return match
    ? `${match[3]}/${match[2]}/${match[1]}`
    : date;
};

const statusColor = (
  status: BookingRequest["status"]
): "warning" | "info" | "error" | "success" => {
  switch (status) {
    case "Pending":
      return "warning";
    case "Contacted":
      return "info";
    case "Rejected":
      return "error";
    case "Scheduled":
      return "success";
  }
};

const surface = {
  borderRadius: 3,
  border: "1px solid #e5eaf2",
  boxShadow: "0 3px 15px rgba(20,40,80,0.04)",
};

export default function LessonBookingRequests() {
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [schedulingId, setSchedulingId] = useState<number | null>(null);

  const [activeRequest, setActiveRequest] =
    useState<BookingRequest | null>(null);

  const [sessionAssignments, setSessionAssignments] =
    useState<SessionAssignment[]>([]);

  const [dialogError, setDialogError] = useState("");

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/lesson-booking-requests");

      setRequests(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not load lesson booking requests."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function updateStatus(
    requestId: number,
    status: "Pending" | "Contacted" | "Rejected"
  ) {
    setUpdatingId(requestId);
    setError("");
    setNotice("");

    try {
      await api.patch(
        `/lesson-booking-requests/${requestId}/status`,
        { status }
      );

      setNotice(`Request #${requestId} updated to ${status}.`);

      await loadRequests();
    } catch (err) {
      setError(
        getErrorMessage(err, "Could not update this request.")
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function openScheduleDialog(request: BookingRequest) {
    setActiveRequest(request);
    setDialogError("");
    setError("");
    setNotice("");
    setLoadingOptions(true);

    const requestedLessons =
      getRequestedLessons(request.lesson_schedule);

    const count = Math.max(
      1,
      Number(request.lesson_count || 1)
    );

    setSessionAssignments(
      Array.from({ length: count }, (_, index) => {
        const requested = requestedLessons[index];

        return {
          instructorId:
            index === 0 && request.preferred_instructor_id
              ? String(request.preferred_instructor_id)
              : "",

          vehicleId: "",

          lessonDate:
            requested?.requested_date ??
            requested?.date ??
            (index === 0 ? request.requested_date || "" : ""),

          lessonTime:
            requested?.requested_time ??
            requested?.time ??
            (index === 0 ? request.requested_time || "" : ""),
        };
      })
    );

    try {
      const [instructorResponse, vehicleResponse] =
        await Promise.all([
          api.get("/instructors"),
          api.get("/vehicles"),
        ]);

      const instructorRows: Instructor[] =
        Array.isArray(instructorResponse.data)
          ? instructorResponse.data
          : [];

      const vehicleRows: Vehicle[] =
        Array.isArray(vehicleResponse.data)
          ? vehicleResponse.data
          : [];

      setInstructors(
        instructorRows.filter(
          item =>
            String(item.status || "Active")
              .trim()
              .toLowerCase() !== "inactive"
        )
      );

      setVehicles(
        vehicleRows.filter(
          item =>
            String(item.status || "Available")
              .trim()
              .toLowerCase() === "available"
        )
      );
    } catch (err) {
      setDialogError(
        getErrorMessage(
          err,
          "Could not load instructors and vehicles."
        )
      );
    } finally {
      setLoadingOptions(false);
    }
  }

  function updateSessionAssignment(
    index: number,
    field: keyof SessionAssignment,
    value: string
  ) {
    setSessionAssignments(previous =>
      previous.map((session, i) =>
        i === index
          ? { ...session, [field]: value }
          : session
      )
    );
  }

  async function scheduleLesson() {
    if (!activeRequest) return;

    const expectedCount = Math.max(
      1,
      Number(activeRequest.lesson_count || 1)
    );

    if (sessionAssignments.length !== expectedCount) {
      setDialogError(
        `This package requires ${expectedCount} lesson assignments.`
      );
      return;
    }

    if (
      sessionAssignments.some(
        session =>
          !session.instructorId ||
          !session.vehicleId ||
          !session.lessonDate ||
          !session.lessonTime
      )
    ) {
      setDialogError(
        "Select an instructor, vehicle, date and time for every lesson."
      );
      return;
    }

    if (
      sessionAssignments.some(
        session => session.lessonDate < localDate()
      )
    ) {
      setDialogError(
        "Every lesson must be scheduled for today or a future date."
      );
      return;
    }

    setSchedulingId(activeRequest.id);
    setDialogError("");
    setError("");

    try {
      const response = await api.post(
        `/lesson-booking-requests/${activeRequest.id}/schedule`,
        {
          session_assignments: sessionAssignments.map(session => ({
            instructor_id: Number(session.instructorId),
            vehicle_id: Number(session.vehicleId),
            lesson_date: session.lessonDate,
            lesson_time: session.lessonTime,
          })),
        }
      );

      setNotice(
        response.data?.message ||
        `Request #${activeRequest.id} scheduled successfully.`
      );

      setActiveRequest(null);

      await loadRequests();
    } catch (err) {
      setDialogError(
        getErrorMessage(
          err,
          "Could not schedule the lessons."
        )
      );
    } finally {
      setSchedulingId(null);
    }
  }

  const renderRequestedSchedule = (
    request: BookingRequest
  ) => {
    const lessons =
      getRequestedLessons(request.lesson_schedule);

    const count = Number(request.lesson_count || 1);

    if (lessons.length > 0) {
      return (
        <Stack spacing={1} sx={{ mt: 1 }}>
          {lessons.map((lesson, index) => (
            <Box
              key={`${request.id}-${index}`}
              sx={{
                bgcolor: "#f5f7fb",
                borderRadius: 2,
                p: 1.2,
              }}
            >
              <Typography variant="caption" fontWeight={700}>
                Lesson {lesson.lesson_number ?? index + 1}
              </Typography>

              <Typography variant="body2">
                {formatDate(
                  lesson.requested_date ?? lesson.date
                )}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
              >
                {lesson.requested_time ??
                  lesson.time ??
                  "Not provided"}
              </Typography>
            </Box>
          ))}

          {lessons.length < count && (
            <Typography
              variant="caption"
              color="warning.main"
            >
              Only {lessons.length} of {count} requested sessions were returned.
            </Typography>
          )}
        </Stack>
      );
    }

    return (
      <Box sx={{ mt: 1 }}>
        <Typography variant="body2">
          {formatDate(request.requested_date)} ·{" "}
          {request.requested_time || "Time not provided"}
        </Typography>

        {count > 1 && (
          <Typography
            variant="caption"
            color="warning.main"
          >
            Confirm remaining dates with the customer.
          </Typography>
        )}
      </Box>
    );
  };

  const pending = requests.filter(
    r => r.status === "Pending"
  ).length;

  const contacted = requests.filter(
    r => r.status === "Contacted"
  ).length;

  const scheduled = requests.filter(
    r => r.status === "Scheduled"
  ).length;

  const rejected = requests.filter(
    r => r.status === "Rejected"
  ).length;

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f4f7fb",
        p: { xs: 2, md: 4 },
        boxSizing: "border-box",
        width: "100%",
        minWidth: 0,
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
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
            mb: 4,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              fontWeight={800}
              color="#172b4d"
            >
              Public Lesson Requests
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ mt: 0.8 }}
            >
              Manage customer enquiries, preferred schedules and lesson bookings.
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<RefreshCw size={17} />}
            onClick={() => void loadRequests()}
            disabled={loading}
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
            Refresh requests
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {notice && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {notice}
          </Alert>
        )}

        {/* SUMMARY CARDS */}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr 1fr",
              md: "repeat(4, 1fr)",
            },
            gap: 2,
            mb: 3,
          }}
        >
          {[
            {
              label: "Total requests",
              value: requests.length,
              color: "#173b70",
            },
            {
              label: "Pending",
              value: pending,
              color: "#b7791f",
            },
            {
              label: "Contacted",
              value: contacted,
              color: "#2563a6",
            },
            {
              label: "Scheduled",
              value: scheduled,
              color: "#16834b",
            },
          ].map(item => (
            <Paper
              key={item.label}
              sx={{
                ...surface,
                p: 2.5,
              }}
            >
              <Typography
                color="text.secondary"
                variant="body2"
              >
                {item.label}
              </Typography>

              <Typography
                variant="h4"
                fontWeight={800}
                sx={{
                  color: item.color,
                  mt: 1,
                }}
              >
                {item.value}
              </Typography>
            </Paper>
          ))}
        </Box>

        {/* OVERVIEW */}

        <Paper
          sx={{
            ...surface,
            p: 2.5,
            mb: 3,
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
          >
            <ClipboardList
              size={20}
              color="#173b70"
            />

            <Typography
              fontWeight={700}
              color="#172b4d"
            >
              Booking request overview
            </Typography>
          </Stack>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1 }}
          >
            Review customer details and preferred dates. Confirm instructor and vehicle availability before scheduling.
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 2 }}
            flexWrap="wrap"
          >
            <Chip
              label={`${pending} pending`}
              color="warning"
              size="small"
            />

            <Chip
              label={`${contacted} contacted`}
              color="info"
              size="small"
            />

            <Chip
              label={`${scheduled} scheduled`}
              color="success"
              size="small"
            />

            <Chip
              label={`${rejected} rejected`}
              color="error"
              size="small"
            />
          </Stack>
        </Paper>

        {/* CUSTOMER REQUESTS */}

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
              textAlign: "center",
            }}
          >
            <Typography
              variant="h6"
              fontWeight={800}
              color="#172b4d"
            >
              Customer requests
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              {requests.length} request(s) received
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
          ) : requests.length === 0 ? (
            <Box
              sx={{
                textAlign: "center",
                p: 7,
              }}
            >
              <ClipboardList
                size={38}
                color="#94a3b8"
              />

              <Typography
                fontWeight={700}
                sx={{ mt: 2 }}
              >
                No booking requests found
              </Typography>

              <Typography
                color="text.secondary"
                variant="body2"
                sx={{ mt: 1 }}
              >
                New customer requests will appear here.
              </Typography>
            </Box>
          ) : (
            <TableContainer
              sx={{
                width: "100%",
                maxWidth: "100%",
                overflowX: "auto",
                overflowY: "visible",
                WebkitOverflowScrolling: "touch",

                "&::-webkit-scrollbar": {
                  height: "9px",
                },

                "&::-webkit-scrollbar-thumb": {
                  backgroundColor: "#b8c5d6",
                  borderRadius: "10px",
                },

                "&::-webkit-scrollbar-track": {
                  backgroundColor: "#f1f5f9",
                },
              }}
            >
              <Table
                sx={{
                  width: "100%",
                  minWidth: 1100,
                  tableLayout: "auto",

                  "& th": {
                    whiteSpace: "nowrap",
                    padding: "14px 12px",
                  },

                  "& td": {
                    padding: "14px 12px",
                    verticalAlign: "top",
                  },
                }}
              >
                <TableHead>
                  <TableRow sx={{ bgcolor: "#f7f9fc" }}>
                    {[
                      "Customer",
                      "Contact details",
                      "Package & schedule",
                      "Instructor",
                      "Notes",
                      "Status",
                      "Update",
                      "Action",
                    ].map(label => (
                      <TableCell
                        key={label}
                        sx={{
                          fontWeight: 800,
                          color: "#52627a",
                          fontSize: 12,
                          textTransform: "uppercase",
                        }}
                      >
                        {label}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {requests.map(request => {
                    const count = Number(
                      request.lesson_count || 1
                    );

                    return (
                      <TableRow
                        key={request.id}
                        hover
                      >
                        <TableCell sx={{ minWidth: 150 }}>
                          <Typography fontWeight={700}>
                            {request.customer_name}
                          </Typography>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Request #{request.id}
                          </Typography>

                          {request.lesson_id && (
                            <Typography
                              display="block"
                              variant="caption"
                              color="success.main"
                            >
                              Lesson #{request.lesson_id}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell sx={{ minWidth: 170 }}>
                          <Stack spacing={0.7}>
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                            >
                              <Phone size={14} />

                              <Typography variant="body2">
                                {request.customer_phone}
                              </Typography>
                            </Stack>

                            {request.customer_email && (
                              <Stack
                                direction="row"
                                spacing={1}
                                alignItems="center"
                              >
                                <Mail size={14} />

                                <Typography variant="body2">
                                  {request.customer_email}
                                </Typography>
                              </Stack>
                            )}
                          </Stack>
                        </TableCell>

                        <TableCell sx={{ minWidth: 220 }}>
                          <Typography fontWeight={700}>
                            {request.service_name ||
                              "Driving lesson package"}
                          </Typography>

                          <Typography variant="body2">
                            {count}{" "}
                            {count === 1 ? "lesson" : "lessons"}
                          </Typography>

                          <Typography
                            color="success.main"
                            fontWeight={800}
                          >
                            {formatPrice(request.total_price)}
                          </Typography>

                          {renderRequestedSchedule(request)}
                        </TableCell>

                        <TableCell sx={{ minWidth: 130 }}>
                          {request.preferred_instructor_name ||
                            "Any available"}
                        </TableCell>

                        <TableCell
                          sx={{
                            minWidth: 150,
                            maxWidth: 220,
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              whiteSpace: "normal",
                              overflowWrap: "anywhere",
                            }}
                          >
                            {request.customer_notes || "—"}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          <Chip
                            label={request.status}
                            color={statusColor(request.status)}
                            size="small"
                            sx={{ fontWeight: 700 }}
                          />
                        </TableCell>

                        <TableCell sx={{ minWidth: 140 }}>
                          <Select
                            fullWidth
                            size="small"
                            value={request.status}
                            disabled={
                              updatingId === request.id ||
                              request.status === "Scheduled"
                            }
                            onChange={event =>
                              void updateStatus(
                                request.id,
                                event.target.value as
                                  | "Pending"
                                  | "Contacted"
                                  | "Rejected"
                              )
                            }
                          >
                            <MenuItem value="Pending">
                              Pending
                            </MenuItem>

                            <MenuItem value="Contacted">
                              Contacted
                            </MenuItem>

                            <MenuItem value="Rejected">
                              Rejected
                            </MenuItem>

                            {request.status === "Scheduled" && (
                              <MenuItem value="Scheduled">
                                Scheduled
                              </MenuItem>
                            )}
                          </Select>
                        </TableCell>

                        <TableCell sx={{ minWidth: 145 }}>
                          <Button
                            variant="contained"
                            size="small"
                            disabled={
                              request.status === "Rejected" ||
                              request.status === "Scheduled" ||
                              schedulingId === request.id
                            }
                            onClick={() =>
                              void openScheduleDialog(request)
                            }
                            sx={{
                              bgcolor: "#173b70",
                              borderRadius: 2,
                              whiteSpace: "nowrap",

                              "&:hover": {
                                bgcolor: "#102c55",
                              },
                            }}
                          >
                            {request.status === "Scheduled"
                              ? "Scheduled"
                              : "Schedule"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Box>

      {/* SCHEDULING DIALOG */}

      <Dialog
        open={Boolean(activeRequest)}
        onClose={() => {
          if (schedulingId === null) {
            setActiveRequest(null);
            setDialogError("");
          }
        }}
        fullWidth
        maxWidth="md"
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
            Schedule package lessons
          </Typography>

          <Typography
            variant="body2"
            sx={{ color: "#dbeafe" }}
          >
            Assign an instructor, vehicle, date and time to each lesson.
          </Typography>
        </DialogTitle>

        <DialogContent
          sx={{
            bgcolor: "#f7f9fc",
            pt: 3,
          }}
        >
          {activeRequest && (
            <Box
              sx={{
                display: "grid",
                gap: 2,
                pt: 1,
              }}
            >
              <Paper
                sx={{
                  ...surface,
                  p: 2,
                }}
              >
                <Typography
                  fontWeight={800}
                  color="#172b4d"
                >
                  {activeRequest.customer_name}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {activeRequest.customer_phone}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{ mt: 1 }}
                >
                  {activeRequest.service_name ||
                    "Driving lesson package"}{" "}
                  · {activeRequest.lesson_count} lessons
                </Typography>

                <Typography
                  fontWeight={800}
                  color="success.main"
                >
                  {formatPrice(activeRequest.total_price)}
                </Typography>

                <Typography
                  fontWeight={700}
                  sx={{ mt: 2 }}
                >
                  Customer's preferred schedule
                </Typography>

                {renderRequestedSchedule(activeRequest)}
              </Paper>

              <Alert severity="info">
                Confirm availability before scheduling the complete package.
              </Alert>

              {dialogError && (
                <Alert severity="error">
                  {dialogError}
                </Alert>
              )}

              {loadingOptions ? (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    p: 3,
                  }}
                >
                  <CircularProgress />
                </Box>
              ) : (
                <>
                  {instructors.length === 0 && (
                    <Alert severity="warning">
                      No active instructors were found.
                    </Alert>
                  )}

                  {vehicles.length === 0 && (
                    <Alert severity="warning">
                      No available vehicles were found.
                    </Alert>
                  )}

                  {sessionAssignments.map((session, index) => (
                    <Paper
                      key={`${activeRequest.id}-${index}`}
                      sx={{
                        ...surface,
                        p: 2.5,
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        sx={{ mb: 2 }}
                      >
                        <CalendarDays
                          size={19}
                          color="#173b70"
                        />

                        <Typography
                          fontWeight={800}
                          color="#173b70"
                        >
                          Lesson {index + 1} of{" "}
                          {sessionAssignments.length}
                        </Typography>
                      </Stack>

                      <Stack spacing={2}>
                        <FormControl
                          fullWidth
                          required
                        >
                          <InputLabel
                            id={`instructor-label-${index}`}
                          >
                            Instructor
                          </InputLabel>

                          <Select
                            labelId={`instructor-label-${index}`}
                            label="Instructor"
                            value={session.instructorId}
                            onChange={event =>
                              updateSessionAssignment(
                                index,
                                "instructorId",
                                event.target.value
                              )
                            }
                          >
                            {instructors.map(instructor => (
                              <MenuItem
                                key={instructor.id}
                                value={String(instructor.id)}
                              >
                                {instructor.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>

                        <FormControl
                          fullWidth
                          required
                        >
                          <InputLabel
                            id={`vehicle-label-${index}`}
                          >
                            Vehicle
                          </InputLabel>

                          <Select
                            labelId={`vehicle-label-${index}`}
                            label="Vehicle"
                            value={session.vehicleId}
                            onChange={event =>
                              updateSessionAssignment(
                                index,
                                "vehicleId",
                                event.target.value
                              )
                            }
                          >
                            {vehicles.map(vehicle => (
                              <MenuItem
                                key={vehicle.id}
                                value={String(vehicle.id)}
                              >
                                {vehicle.registration}

                                {vehicle.make
                                  ? ` - ${vehicle.make}`
                                  : ""}

                                {vehicle.model
                                  ? ` ${vehicle.model}`
                                  : ""}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>

                        <TextField
                          label="Lesson date"
                          type="date"
                          value={session.lessonDate}
                          onChange={event =>
                            updateSessionAssignment(
                              index,
                              "lessonDate",
                              event.target.value
                            )
                          }
                          inputProps={{
                            min: localDate(),
                          }}
                          InputLabelProps={{
                            shrink: true,
                          }}
                          required
                          fullWidth
                        />

                        <TextField
                          label="Lesson time"
                          type="time"
                          value={session.lessonTime}
                          onChange={event =>
                            updateSessionAssignment(
                              index,
                              "lessonTime",
                              event.target.value
                            )
                          }
                          InputLabelProps={{
                            shrink: true,
                          }}
                          required
                          fullWidth
                        />
                      </Stack>
                    </Paper>
                  ))}
                </>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            bgcolor: "white",
            p: 2,
          }}
        >
          <Button
            onClick={() => {
              if (schedulingId === null) {
                setActiveRequest(null);
                setDialogError("");
              }
            }}
            disabled={schedulingId !== null}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={() => void scheduleLesson()}
            disabled={
              loadingOptions ||
              schedulingId !== null ||
              instructors.length === 0 ||
              vehicles.length === 0 ||
              sessionAssignments.length === 0
            }
            startIcon={
              <CheckCircle2 size={17} />
            }
            sx={{
              bgcolor: "#173b70",
              px: 3,

              "&:hover": {
                bgcolor: "#102c55",
              },
            }}
          >
            {schedulingId !== null
              ? "Scheduling..."
              : "Schedule all lessons"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
