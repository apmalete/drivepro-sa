
import { useEffect, useState } from "react";

import {
  Box,
  Paper,
  Typography,
  Button,
  Tabs,
  Tab,
  Stack,
  Container,
} from "@mui/material";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";

import StudentTable from "../Components/StudentTable";
import StudentForm from "../Components/StudentForm";
import StudentProfile from "../Components/StudentProfile";
import PaymentForm from "../Components/PaymentForm";
import LessonForm from "../Components/LessonForm";

import type { Student } from "../types/Student";
import type { Payment } from "../types/Payment";
import type { Lesson } from "../Components/LessonForm";

import {
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
} from "../services/studentService";

import { addPayment } from "../services/paymentService";
import { addLesson } from "../services/lessonService";

import api from "../services/api";

// ==========================================
// DESIGN
// ==========================================

const COLORS = {
  navy: "#142D50",
  blue: "#3267E8",
  background: "#F4F7FC",
  white: "#FFFFFF",
  text: "#25344A",
  muted: "#718096",
  border: "#E5EAF2",
  green: "#15966B",
  purple: "#7956CE",
  orange: "#D88927",
};

// ==========================================
// EMPTY PAYMENT
// ==========================================

const emptyPayment: Payment = {
  receiptNo: "",
  studentId: 0,
  studentName: "",
  studentNumber: "",
  courseFee: 0,
  amountPaid: 0,
  balance: 0,
  paymentDate: new Date().toISOString().split("T")[0],
  paymentMethod: "Cash",
  amount: 0,
  reference: "",
  notes: "",
};

// ==========================================
// LESSON SUPPORT TYPES
// ==========================================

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

type StudentView = "all" | "learners" | "licences";

// ==========================================
// SUMMARY CARD
// ==========================================

type SummaryCardProps = {
  title: string;
  value: number;
  icon: React.ReactNode;
  accent: string;
};

function SummaryCard({
  title,
  value,
  icon,
  accent,
}: SummaryCardProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: 3,
        border: `1px solid ${COLORS.border}`,
        backgroundColor: COLORS.white,
        height: "100%",
        transition: "0.2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 8px 22px rgba(20,45,80,0.07)",
        },
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        spacing={2}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              color: COLORS.muted,
              fontSize: 13,
              fontWeight: 600,
              mb: 1,
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              color: COLORS.navy,
              fontSize: 29,
              fontWeight: 800,
              lineHeight: 1.2,
            }}
          >
            {value}
          </Typography>
        </Box>

        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2.5,
            backgroundColor: `${accent}16`,
            color: accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            "& .MuiSvgIcon-root": {
              fontSize: 25,
            },
          }}
        >
          {icon}
        </Box>
      </Stack>
    </Paper>
  );
}

// ==========================================
// STUDENTS PAGE
// ==========================================

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);

  const [selectedStudent, setSelectedStudent] =
    useState<Student | null>(null);

  const [lessonStudent, setLessonStudent] =
    useState<Student | null>(null);

  const [payment, setPayment] = useState<Payment>(emptyPayment);

  const [studentView, setStudentView] =
    useState<StudentView>("all");

  // ==========================================
  // LOAD STUDENTS
  // ==========================================

  const loadStudents = async () => {
    try {
      const data = await getStudents();
      setStudents(data);
    } catch (error) {
      console.error("Error loading students:", error);
    }
  };

  // ==========================================
  // LOAD INSTRUCTORS
  // ==========================================

  const loadInstructors = async () => {
    try {
      const response = await api.get("/instructors");
      setInstructors(response.data);
    } catch (error) {
      console.error("Error loading instructors:", error);
    }
  };

  // ==========================================
  // LOAD VEHICLES
  // ==========================================

  const loadVehicles = async () => {
    try {
      const response = await api.get("/vehicles");
      setVehicles(response.data);
    } catch (error) {
      console.error("Error loading vehicles:", error);
    }
  };

  // ==========================================
  // LOAD DATA
  // ==========================================

  useEffect(() => {
    loadStudents();
    loadInstructors();
    loadVehicles();
  }, []);

  // ==========================================
  // STUDENT COUNTS
  // ==========================================

  const learnerCount = students.filter(
    (student) =>
      (student.learnerStatus || "Not Applicable") !==
      "Not Applicable"
  ).length;

  const licenceCount = students.filter(
    (student) =>
      (student.licenceStatus || "Not Applicable") !==
      "Not Applicable"
  ).length;

  // ==========================================
  // ADD STUDENT
  // ==========================================

  const handleAdd = () => {
    setSelectedStudent(null);
    setOpen(true);
  };

  // ==========================================
  // VIEW STUDENT
  // ==========================================

  const handleView = (student: Student) => {
    setSelectedStudent(student);
    setProfileOpen(true);
  };

  // ==========================================
  // EDIT STUDENT
  // ==========================================

  const handleEdit = (student: Student) => {
    setSelectedStudent(student);
    setOpen(true);
  };

  // ==========================================
  // DELETE STUDENT
  // ==========================================

  const handleDelete = async (student: Student) => {
    if (!student.id) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${student.fullname}?`
    );

    if (!confirmDelete) return;

    try {
      await deleteStudent(student.id);

      alert("Student deleted successfully.");

      await loadStudents();
    } catch (error) {
      console.error(error);
      alert("Failed to delete student.");
    }
  };

  // ==========================================
  // SAVE STUDENT
  // ==========================================

  const handleSave = async (student: Student) => {
    try {
      if (student.id) {
        await updateStudent(student.id, student);
        alert("Student updated successfully.");
      } else {
        await addStudent(student);
        alert("Student added successfully.");
      }

      setOpen(false);
      setSelectedStudent(null);

      await loadStudents();
    } catch (error) {
      console.error(error);
      alert("Failed to save student.");
    }
  };

  // ==========================================
  // OPEN NEW PAYMENT
  // ==========================================

  const handleNewPayment = (student: Student) => {
    setProfileOpen(false);

    const newPayment: Payment = {
      ...emptyPayment,
      receiptNo: `REC${Date.now()}`,
      studentId: student.id || 0,
      studentName: student.fullname,
      studentNumber: student.studentNo,
      courseFee: Number(student.courseFee),
      amountPaid: Number(student.amountPaid),
      balance: Number(student.balance),
      paymentDate: new Date().toISOString().split("T")[0],
    };

    setPayment(newPayment);
    setPaymentOpen(true);
  };

  // ==========================================
  // OPEN BOOK LESSON
  // ==========================================

  const handleBookLesson = (student: Student) => {
    setProfileOpen(false);
    setLessonStudent(student);
    setLessonOpen(true);
  };

  // ==========================================
  // CLOSE LESSON FORM
  // ==========================================

  const handleCloseLesson = () => {
    setLessonOpen(false);
    setLessonStudent(null);
  };

  // ==========================================
  // SAVE LESSON
  // ==========================================

  const handleSaveLesson = async (lesson: Lesson) => {
    try {
      await addLesson(lesson);

      alert("Lesson booked successfully.");

      handleCloseLesson();
    } catch (error) {
      console.error("Lesson booking error:", error);
      alert("Failed to book lesson.");
      throw error;
    }
  };

  // ==========================================
  // PAYMENT FORM CHANGE
  // ==========================================

  const handlePaymentChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (name === "amount") {
      const amount = Number(value);

      setPayment((previous) => ({
        ...previous,
        amount,
        balance:
          previous.courseFee -
          (previous.amountPaid + amount),
      }));

      return;
    }

    setPayment((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==========================================
  // SAVE PAYMENT
  // ==========================================

  const handleSavePayment = async () => {
    try {
      if (!payment.studentId) {
        alert("Please select a student.");
        return;
      }

      if (payment.amount <= 0) {
        alert("Please enter a valid payment amount.");
        return;
      }

      await addPayment(payment);

      alert("Payment saved successfully.");

      setPaymentOpen(false);
      setPayment(emptyPayment);

      await loadStudents();
    } catch (error) {
      console.error("Payment error:", error);
      alert("Failed to save payment.");
    }
  };

  // ==========================================
  // CHANGE STUDENT VIEW
  // ==========================================

  const handleViewChange = (
    _event: React.SyntheticEvent,
    newValue: StudentView
  ) => {
    setStudentView(newValue);
  };

  // ==========================================
  // PAGE DESIGN
  // ==========================================

  return (
    <Box
      sx={{
        minHeight: "100%",
        backgroundColor: COLORS.background,
        py: { xs: 2, md: 3 },
      }}
    >
      <Container maxWidth="xl">
        {/* PAGE HEADING */}

        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
          spacing={2}
          sx={{ mb: 3 }}
        >
          <Box>
            <Typography
              sx={{
                color: COLORS.navy,
                fontSize: { xs: 25, md: 30 },
                fontWeight: 800,
                lineHeight: 1.3,
              }}
            >
              Student Management
            </Typography>

            <Typography
              sx={{
                color: COLORS.muted,
                fontSize: 14,
                mt: 0.75,
              }}
            >
              Manage student records, learner licences and driving progress.
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={handleAdd}
            sx={{
              px: 2.5,
              py: 1.25,
              borderRadius: 2.5,
              textTransform: "none",
              fontWeight: 700,
              backgroundColor: COLORS.blue,
              boxShadow: "0 5px 14px rgba(50,103,232,0.2)",
              "&:hover": {
                backgroundColor: COLORS.navy,
              },
            }}
          >
            Add New Student
          </Button>
        </Stack>

        {/* SUMMARY CARDS */}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(3, minmax(0, 1fr))",
            },
            gap: 2,
            mb: 3,
          }}
        >
          <SummaryCard
            title="Total Students"
            value={students.length}
            icon={<PeopleAltOutlinedIcon />}
            accent={COLORS.blue}
          />

          <SummaryCard
            title="Learner Licence Records"
            value={learnerCount}
            icon={<SchoolOutlinedIcon />}
            accent={COLORS.purple}
          />

          <SummaryCard
            title="Driving Licence Records"
            value={licenceCount}
            icon={<BadgeOutlinedIcon />}
            accent={COLORS.green}
          />
        </Box>

        {/* STUDENT MANAGEMENT PANEL */}

        <Paper
          elevation={0}
          sx={{
            border: `1px solid ${COLORS.border}`,
            borderRadius: 3,
            backgroundColor: COLORS.white,
            overflow: "hidden",
          }}
        >
          {/* PANEL HEADING */}

          <Box
            sx={{
              px: { xs: 2, md: 3 },
              pt: 2.5,
              pb: 2,
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.5}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#EEF4FF",
                  color: COLORS.blue,
                }}
              >
                <GroupsOutlinedIcon />
              </Box>

              <Box>
                <Typography
                  sx={{
                    color: COLORS.navy,
                    fontWeight: 750,
                    fontSize: 17,
                  }}
                >
                  Student Directory
                </Typography>

                <Typography
                  sx={{
                    color: COLORS.muted,
                    fontSize: 12,
                  }}
                >
                  View and manage registered students
                </Typography>
              </Box>
            </Stack>
          </Box>

          <Box
            sx={{
              borderBottom: `1px solid ${COLORS.border}`,
              px: { xs: 1, md: 2 },
            }}
          >
            <Tabs
              value={studentView}
              onChange={handleViewChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                minHeight: 54,
                "& .MuiTab-root": {
                  minHeight: 54,
                  textTransform: "none",
                  fontSize: 13,
                  fontWeight: 700,
                  color: COLORS.muted,
                  px: 2,
                },
                "& .Mui-selected": {
                  color: `${COLORS.blue} !important`,
                },
                "& .MuiTabs-indicator": {
                  height: 3,
                  borderRadius: "3px 3px 0 0",
                  backgroundColor: COLORS.blue,
                },
              }}
            >
              <Tab
                value="all"
                label={`All Students (${students.length})`}
              />

              <Tab
                value="learners"
                label={`Learners (${learnerCount})`}
              />

              <Tab
                value="licences"
                label={`Licences (${licenceCount})`}
              />
            </Tabs>
          </Box>

          {/* STUDENT TABLE */}

          <Box sx={{ p: { xs: 1.5, md: 2.5 } }}>
            <StudentTable
              students={students}
              view={studentView}
              onView={handleView}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </Box>
        </Paper>

        {/* STUDENT FORM */}

        <StudentForm
          open={open}
          student={selectedStudent}
          onClose={() => {
            setOpen(false);
            setSelectedStudent(null);
          }}
          onSave={handleSave}
        />

        {/* STUDENT PROFILE */}

        <StudentProfile
          open={profileOpen}
          student={selectedStudent}
          onClose={() => {
            setProfileOpen(false);
            setSelectedStudent(null);
          }}
          onNewPayment={handleNewPayment}
          onBookLesson={handleBookLesson}
        />

        {/* PAYMENT FORM */}

        <PaymentForm
          open={paymentOpen}
          payment={payment}
          students={students}
          onClose={() => {
            setPaymentOpen(false);
            setPayment(emptyPayment);
          }}
          onChange={handlePaymentChange}
          onSave={handleSavePayment}
        />

        {/* LESSON FORM */}

        <LessonForm
          open={lessonOpen}
          student={lessonStudent}
          students={students}
          instructors={instructors}
          vehicles={vehicles}
          onClose={handleCloseLesson}
          onSave={handleSaveLesson}
        />
      </Container>
    </Box>
  );
}
