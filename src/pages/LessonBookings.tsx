
import { useEffect, useState } from "react";

import {
  Button,
  Paper,
  Typography,
  Box,
  Grid,
  Chip,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import EventNoteIcon from "@mui/icons-material/EventNote";
import SchoolIcon from "@mui/icons-material/School";
import GroupsIcon from "@mui/icons-material/Groups";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";

import LessonForm from "../Components/LessonForm";
import LessonCalendar from "../Components/LessonCalendar";
import LessonTable from "../Components/LessonTable";

import type { Lesson } from "../Components/LessonForm";

import api from "../services/api";

// ==========================================
// TYPES
// ==========================================

type Student = {
  id?: number;
  fullname: string;
};

type Instructor = {
  id?: number;
  name: string;
};

type Vehicle = {
  id?: number;
  registration: string;
  make: string;
  model: string;
};

// ==========================================
// GET LOGGED-IN USER SCHOOL
// ==========================================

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

// ==========================================
// SUMMARY CARD
// ==========================================

function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        height: "100%",
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        backgroundColor: "#ffffff",
        transition: "all 0.2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 8px 22px rgba(15, 23, 42, 0.07)",
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <Box>
          <Typography
            sx={{
              color: "#64748b",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              mt: 1,
              fontSize: 32,
              lineHeight: 1.2,
              fontWeight: 800,
              color: "#17365d",
            }}
          >
            {value}
          </Typography>

          <Typography
            sx={{
              mt: 1,
              fontSize: 12,
              color: "#94a3b8",
            }}
          >
            {subtitle}
          </Typography>
        </Box>

        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color,
            backgroundColor: `${color}15`,
            "& svg": {
              fontSize: 25,
            },
          }}
        >
          {icon}
        </Box>
      </Box>
    </Paper>
  );
}

// ==========================================
// COMPONENT
// ==========================================

function LessonBookings() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [lessonFormOpen, setLessonFormOpen] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  // ==========================================
  // LOAD DATA
  // ==========================================

  useEffect(() => {
    loadLessons();
    loadStudents();
    loadInstructors();
    loadVehicles();
  }, []);

  // ==========================================
  // LOAD LESSONS
  // ==========================================

  async function loadLessons() {
    try {
      const schoolId = getSchoolId();

      const response = await api.get("/lessons", {
        params: { school_id: schoolId },
      });

      setLessons(response.data);
    } catch (error) {
      console.error("Error loading lessons:", error);
    }
  }

  // ==========================================
  // LOAD STUDENTS
  // ==========================================

  async function loadStudents() {
    try {
      const schoolId = getSchoolId();

      const response = await api.get("/students", {
        params: { school_id: schoolId },
      });

      setStudents(response.data);
    } catch (error) {
      console.error("Error loading students:", error);
    }
  }

  // ==========================================
  // LOAD INSTRUCTORS
  // ==========================================

  async function loadInstructors() {
    try {
      const schoolId = getSchoolId();

      const response = await api.get("/instructors", {
        params: { school_id: schoolId },
      });

      setInstructors(response.data);
    } catch (error) {
      console.error("Error loading instructors:", error);
    }
  }

  // ==========================================
  // LOAD VEHICLES
  // ==========================================

  async function loadVehicles() {
    try {
      const schoolId = getSchoolId();

      const response = await api.get("/vehicles", {
        params: { school_id: schoolId },
      });

      console.log("SCHOOL ID:", schoolId);
      console.log("VEHICLES RECEIVED:", response.data);

      setVehicles(response.data);
    } catch (error) {
      console.error("Error loading vehicles:", error);
    }
  }

  // ==========================================
  // OPEN NEW LESSON
  // ==========================================

  function handleAddLesson() {
    setSelectedLesson(null);
    setLessonFormOpen(true);
  }

  // ==========================================
  // SAVE NEW OR UPDATED LESSON
  // ==========================================

  async function handleLessonSave(lesson: Lesson) {
    try {
      const schoolId = getSchoolId();

      if (lesson.id) {
        await api.put(`/lessons/${lesson.id}`, {
          ...lesson,
          school_id: schoolId,
        });

        alert("Lesson updated successfully.");
      } else {
        await api.post("/lessons", {
          ...lesson,
          school_id: schoolId,
        });

        alert("Lesson booked successfully.");
      }

      setLessonFormOpen(false);
      setSelectedLesson(null);

      await loadLessons();
    } catch (error: any) {
      console.error("Error saving lesson:", error);

      const message =
        error?.response?.data?.message ||
        "Failed to save lesson.";

      alert(message);
      throw error;
    }
  }

  // ==========================================
  // EDIT LESSON
  // ==========================================

  function editLesson(id: number) {
    const lesson = lessons.find((item) => item.id === id);

    if (!lesson) {
      alert("Lesson could not be found.");
      return;
    }

    setSelectedLesson(lesson);
    setLessonFormOpen(true);
  }

  // ==========================================
  // DELETE LESSON
  // ==========================================

  async function deleteLesson(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this lesson?"
    );

    if (!confirmed) return;

    try {
      const schoolId = getSchoolId();

      await api.delete(`/lessons/${id}`, {
        params: { school_id: schoolId },
      });

      alert("Lesson deleted successfully.");

      await loadLessons();
    } catch (error) {
      console.error("Error deleting lesson:", error);
      alert("Failed to delete lesson.");
    }
  }

  // ==========================================
  // CALENDAR EVENTS
  // ==========================================

  const calendarEvents = lessons.map((lesson) => {
    const start = new Date(
      `${lesson.lesson_date}T${lesson.lesson_time}`
    );

    const end = new Date(start);

    end.setHours(end.getHours() + 1);

    return {
      id: lesson.id ?? 0,
      title: `${lesson.student} - ${lesson.instructor}`,
      start,
      end,
    };
  });

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <Box
      sx={{
        minHeight: "100%",
        backgroundColor: "#f3f6fc",
        p: { xs: 2, md: 3 },
      }}
    >
      <Box sx={{ maxWidth: 1450, mx: "auto" }}>

        {/* PAGE HEADER */}

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            flexWrap: "wrap",
            gap: 2,
            mb: 3,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box
              sx={{
                width: 54,
                height: 54,
                borderRadius: 3,
                backgroundColor: "#e8efff",
                color: "#3764ee",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CalendarMonthIcon sx={{ fontSize: 30 }} />
            </Box>

            <Box>
              <Typography
                sx={{
                  fontSize: { xs: 25, md: 32 },
                  fontWeight: 800,
                  color: "#17365d",
                  lineHeight: 1.2,
                }}
              >
                Lesson Bookings
              </Typography>

              <Typography sx={{ color: "#64748b", mt: 0.5 }}>
                Schedule and manage your driving lessons
              </Typography>
            </Box>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddLesson}
            sx={{
              backgroundColor: "#3764ee",
              borderRadius: 2.5,
              px: 3,
              py: 1.4,
              fontWeight: 700,
              textTransform: "none",
              fontSize: 15,
              boxShadow: "0 5px 14px rgba(55,100,238,0.2)",
              "&:hover": {
                backgroundColor: "#2852d8",
              },
            }}
          >
            Book New Lesson
          </Button>
        </Box>

        {/* SUMMARY CARDS */}

        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <SummaryCard
              title="Total Bookings"
              value={lessons.length}
              subtitle="Lessons recorded"
              icon={<EventNoteIcon />}
              color="#3764ee"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <SummaryCard
              title="Registered Students"
              value={students.length}
              subtitle="Available students"
              icon={<SchoolIcon />}
              color="#8b5cf6"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <SummaryCard
              title="Instructors"
              value={instructors.length}
              subtitle="Available instructors"
              icon={<GroupsIcon />}
              color="#059669"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <SummaryCard
              title="Vehicles"
              value={vehicles.length}
              subtitle="Registered school vehicles"
              icon={<DirectionsCarIcon />}
              color="#f59e0b"
            />
          </Grid>
        </Grid>

        {/* CALENDAR SECTION */}

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            mb: 3,
            borderRadius: 3,
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 2,
              mb: 3,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  backgroundColor: "#eaf0ff",
                  color: "#3764ee",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CalendarMonthIcon />
              </Box>

              <Box>
                <Typography
                  sx={{
                    fontSize: 20,
                    fontWeight: 800,
                    color: "#17365d",
                  }}
                >
                  Lesson Calendar
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  View and manage scheduled lessons
                </Typography>
              </Box>
            </Box>

            <Chip
              icon={<EventAvailableIcon />}
              label={`${lessons.length} recorded lessons`}
              sx={{
                backgroundColor: "#eff6ff",
                color: "#2563eb",
                fontWeight: 700,
              }}
            />
          </Box>

          <Box
            sx={{
              "& .rbc-calendar": {
                fontFamily: "inherit",
              },
              "& .rbc-toolbar button": {
                borderRadius: "7px",
              },
              "& .rbc-toolbar button.rbc-active": {
                backgroundColor: "#3764ee",
                color: "#ffffff",
                borderColor: "#3764ee",
              },
              "& .rbc-header": {
                padding: "12px 5px",
                fontWeight: 700,
                color: "#334155",
              },
              "& .rbc-event": {
                backgroundColor: "#3764ee",
                borderRadius: "5px",
                padding: "4px 6px",
              },
            }}
          >
            <LessonCalendar lessons={calendarEvents} />
          </Box>
        </Paper>

        {/* LESSON LIST */}

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            mb: 3,
            borderRadius: 3,
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 2,
              mb: 3,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  backgroundColor: "#ecfdf5",
                  color: "#059669",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <EventNoteIcon />
              </Box>

              <Box>
                <Typography
                  sx={{
                    fontSize: 20,
                    fontWeight: 800,
                    color: "#17365d",
                  }}
                >
                  Lesson Directory
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  View, edit and delete lesson bookings
                </Typography>
              </Box>
            </Box>

            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={handleAddLesson}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
              }}
            >
              Add Booking
            </Button>
          </Box>

          <LessonTable
            lessons={lessons}
            onEdit={editLesson}
            onDelete={deleteLesson}
          />
        </Paper>

        {/* LESSON FORM */}

        <LessonForm
          open={lessonFormOpen}
          lesson={selectedLesson}
          students={students}
          instructors={instructors}
          vehicles={vehicles}
          onClose={() => {
            setLessonFormOpen(false);
            setSelectedLesson(null);
          }}
          onSave={handleLessonSave}
        />

      </Box>
    </Box>
  );
}

export default LessonBookings;