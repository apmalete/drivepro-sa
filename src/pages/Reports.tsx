
import { useEffect, useState } from "react";

import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  TextField,
  Typography,
  Divider,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Stack,
  Chip,
} from "@mui/material";

import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import PrintIcon from "@mui/icons-material/Print";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import SearchIcon from "@mui/icons-material/Search";

import api from "../services/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// ==========================================
// REPORT TYPES
// ==========================================

interface PaymentMethodReport {
  paymentMethod: string;
  amount: number;
  count: number;
}

interface InstructorReport {
  instructor: string;
  totalLessons: number;
  completedLessons: number;
  bookedLessons: number;
  cancelledLessons: number;
}

interface VehicleReport {
  vehicle: string;
  totalLessons: number;
  completedLessons: number;
  bookedLessons: number;
  cancelledLessons: number;
}

interface FinancialReport {
  success: boolean;
  startDate: string;
  endDate: string;

  totalIncome: number;
  totalPayments: number;
  outstandingBalance: number;

  totalStudents: number;
  newStudents: number;
  activeStudents: number;
  studentsWithBalance: number;

  totalLessons: number;
  completedLessons: number;
  bookedLessons: number;
  cancelledLessons: number;

  paymentMethods: PaymentMethodReport[];
  instructors: InstructorReport[];
  vehicles: VehicleReport[];
}

// ==========================================
// LOCAL DATE FORMAT
// ==========================================

function getLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ==========================================
// SECTION HEADER
// ==========================================

function SectionHeader({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      sx={{ mb: 2.5 }}
    >
      <Box
        sx={{
          width: 42,
          height: 42,
          borderRadius: 2,
          bgcolor: "#eaf1ff",
          color: "#2855a6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>

      <Box>
        <Typography variant="h6" fontWeight={800} color="#17243b">
          {title}
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>
    </Stack>
  );
}

// ==========================================
// SUMMARY CARD
// ==========================================

function SummaryCard({
  title,
  value,
  description,
  icon,
  color,
  background,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon: React.ReactNode;
  color: string;
  background: string;
}) {
  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid #e7ebf2",
        borderRadius: 3,
        transition: "all 0.2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 8px 24px rgba(25, 45, 80, 0.08)",
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          spacing={1}
        >
          <Box>
            <Typography
              variant="body2"
              color="text.secondary"
              fontWeight={600}
            >
              {title}
            </Typography>

            <Typography
              variant="h4"
              fontWeight={800}
              color="#17243b"
              sx={{
                mt: 1.2,
                fontSize: {
                  xs: "1.5rem",
                  md: "1.8rem",
                },
                overflowWrap: "anywhere",
              }}
            >
              {value}
            </Typography>
          </Box>

          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 2.5,
              bgcolor: background,
              color,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              "& svg": { fontSize: 25 },
            }}
          >
            {icon}
          </Box>
        </Stack>

        {description && (
          <Typography
            variant="caption"
            color="text.secondary"
            display="block"
            sx={{ mt: 1.5 }}
          >
            {description}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

// ==========================================
// REPORT TABLE
// ==========================================

function ReportTable({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        border: "1px solid #e7ebf2",
        borderRadius: 3,
        overflowX: "auto",
        mb: 4,
      }}
    >
      <Table>{children}</Table>
    </TableContainer>
  );
}

// ==========================================
// PERFORMANCE BAR CHART
// ==========================================

function PerformanceBar({
  label,
  completed,
  booked,
  cancelled,
  total,
}: {
  label: string;
  completed: number;
  booked: number;
  cancelled: number;
  total: number;
}) {
  const safeTotal = Math.max(Number(total) || 0, 0);

  const safeCompleted = Math.max(Number(completed) || 0, 0);
  const safeBooked = Math.max(Number(booked) || 0, 0);
  const safeCancelled = Math.max(Number(cancelled) || 0, 0);

  const percentage = (value: number) =>
    safeTotal > 0
      ? Math.min(100, (value / safeTotal) * 100)
      : 0;

  return (
    <Box sx={{ mb: 3 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 1 }}
      >
        <Typography fontWeight={700} color="#263650">
          {label}
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {safeTotal} lessons
        </Typography>
      </Stack>

      <Stack
        direction="row"
        spacing={0.3}
        sx={{
          height: 15,
          borderRadius: 5,
          overflow: "hidden",
          bgcolor: "#edf0f5",
        }}
      >
        {safeTotal > 0 && (
          <>
            {safeCompleted > 0 && (
              <Box
                sx={{
                  width: `${percentage(safeCompleted)}%`,
                  bgcolor: "#269B72",
                }}
              />
            )}

            {safeBooked > 0 && (
              <Box
                sx={{
                  width: `${percentage(safeBooked)}%`,
                  bgcolor: "#E5A33B",
                }}
              />
            )}

            {safeCancelled > 0 && (
              <Box
                sx={{
                  width: `${percentage(safeCancelled)}%`,
                  bgcolor: "#D9534F",
                }}
              />
            )}
          </>
        )}
      </Stack>

      <Stack
        direction="row"
        spacing={2}
        flexWrap="wrap"
        sx={{ mt: 1 }}
      >
        <Typography variant="caption" color="#269B72">
          Completed: {safeCompleted}
        </Typography>

        <Typography variant="caption" color="#B47B20">
          Booked: {safeBooked}
        </Typography>

        <Typography variant="caption" color="#D9534F">
          Cancelled: {safeCancelled}
        </Typography>
      </Stack>
    </Box>
  );
}

// ==========================================
// REPORTS PAGE
// ==========================================

export default function Reports() {
  const today = new Date();

  const firstDay = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  // ========================================
  // STATE
  // ========================================

  const [startDate, setStartDate] = useState(
    getLocalDate(firstDay)
  );

  const [endDate, setEndDate] = useState(
    getLocalDate(today)
  );

  const [report, setReport] =
    useState<FinancialReport | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // ========================================
  // LOAD REPORT
  // ========================================

  const loadReport = async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      setReport(null);

      if (!startDate || !endDate) {
        setErrorMessage(
          "Please select both a start date and an end date."
        );
        return;
      }

      if (startDate > endDate) {
        setErrorMessage(
          "Start date cannot be after the end date."
        );
        return;
      }

      console.log(
        "Loading financial report:",
        startDate,
        endDate
      );

      const userData = localStorage.getItem("user");

      let schoolId = 1;

      try {
        if (userData) {
          const user = JSON.parse(userData);
          schoolId = Number(user?.school_id) || 1;
        }
      } catch (error) {
        console.error(
          "ERROR READING USER SCHOOL:",
          error
        );
      }

      const response = await api.get<FinancialReport>(
        "/reports/financial",
        {
          params: {
            school_id: schoolId,
            startDate,
            endDate,
          },
        }
      );

      console.log(
        "Financial report response:",
        response.data
      );

      setReport(response.data);
    } catch (error: any) {
      console.error(
        "ERROR LOADING FINANCIAL REPORT:",
        error
      );

      const serverMessage =
        error?.response?.data?.message;

      const status = error?.response?.status;

      if (serverMessage) {
        setErrorMessage(
          `Server error ${status || ""}: ${serverMessage}`
        );
      } else if (error?.message) {
        setErrorMessage(
          `Could not load report: ${error.message}`
        );
      } else {
        setErrorMessage(
          "Could not connect to the DrivePro-SA server."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // LOAD WHEN PAGE OPENS
  // ========================================

  useEffect(() => {
    loadReport();
  }, []);

  // ========================================
  // MONEY FORMAT
  // ========================================

  const money = (
    value: number | string | undefined
  ) => {
    return `R ${Number(value || 0).toLocaleString(
      "en-ZA",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    )}`;
  };

  // ========================================
  // CHART CALCULATIONS
  // ========================================

  const paymentMethods = report?.paymentMethods || [];
  const instructors = report?.instructors || [];
  const vehicles = report?.vehicles || [];

  const maximumPayment = Math.max(
    0,
    ...paymentMethods.map((item) => Number(item.amount) || 0)
  );

  const completedPercentage =
    report && report.totalLessons > 0
      ? (report.completedLessons / report.totalLessons) * 100
      : 0;

  const bookedPercentage =
    report && report.totalLessons > 0
      ? (report.bookedLessons / report.totalLessons) * 100
      : 0;

  const cancelledPercentage =
    report && report.totalLessons > 0
      ? (report.cancelledLessons / report.totalLessons) * 100
      : 0;

  const maximumInstructorLessons = Math.max(
    0,
    ...instructors.map((item) => Number(item.totalLessons) || 0)
  );

  const maximumVehicleLessons = Math.max(
    0,
    ...vehicles.map((item) => Number(item.totalLessons) || 0)
  );

  // ========================================
  // PRINT REPORT
  // ========================================

  const handlePrint = () => {
    if (!report) {
      alert("Please generate the report first.");
      return;
    }

    const doc = new jsPDF();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);

    doc.text("DRIVEPRO-SA", 105, 20, {
      align: "center",
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);

    doc.text(
      "Financial & Operations Report",
      105,
      29,
      { align: "center" }
    );

    doc.line(20, 35, 190, 35);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Report Period", 20, 47);

    doc.setFont("helvetica", "normal");
    doc.text(
      `${report.startDate} to ${report.endDate}`,
      20,
      55
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("Financial Summary", 20, 70);

    autoTable(doc, {
      startY: 75,
      head: [[
        "Total Income",
        "Number of Payments",
        "Outstanding Balance",
      ]],
      body: [[
        money(report.totalIncome),
        String(report.totalPayments),
        money(report.outstandingBalance),
      ]],
      theme: "grid",
      styles: {
        fontSize: 10,
        halign: "center",
        valign: "middle",
      },
      headStyles: {
        fontStyle: "bold",
      },
    });

    const studentY =
      (doc as any).lastAutoTable.finalY + 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("Student Summary", 20, studentY);

    autoTable(doc, {
      startY: studentY + 5,
      head: [[
        "Total Students",
        "New Students",
        "Active Students",
        "Students With Balance",
      ]],
      body: [[
        String(report.totalStudents),
        String(report.newStudents),
        String(report.activeStudents),
        String(report.studentsWithBalance),
      ]],
      theme: "grid",
      styles: {
        fontSize: 10,
        halign: "center",
      },
    });

    const lessonY =
      (doc as any).lastAutoTable.finalY + 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("Lesson Summary", 20, lessonY);

    autoTable(doc, {
      startY: lessonY + 5,
      head: [[
        "Total Lessons",
        "Completed",
        "Booked",
        "Cancelled",
      ]],
      body: [[
        String(report.totalLessons),
        String(report.completedLessons),
        String(report.bookedLessons),
        String(report.cancelledLessons),
      ]],
      theme: "grid",
      styles: {
        fontSize: 10,
        halign: "center",
      },
    });

    const paymentY =
      (doc as any).lastAutoTable.finalY + 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("Payment Method Breakdown", 20, paymentY);

    autoTable(doc, {
      startY: paymentY + 5,
      head: [[
        "Payment Method",
        "Number of Payments",
        "Total Amount",
      ]],
      body: paymentMethods.length
        ? paymentMethods.map((item) => [
            item.paymentMethod || "Not specified",
            String(item.count),
            money(item.amount),
          ])
        : [["No payments", "-", "-"]],
      theme: "grid",
      styles: {
        fontSize: 9,
      },
    });

    const instructorY =
      (doc as any).lastAutoTable.finalY + 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("Instructor Performance", 20, instructorY);

    autoTable(doc, {
      startY: instructorY + 5,
      head: [[
        "Instructor",
        "Total",
        "Completed",
        "Booked",
        "Cancelled",
      ]],
      body: instructors.length
        ? instructors.map((item) => [
            item.instructor || "Not specified",
            String(item.totalLessons),
            String(item.completedLessons),
            String(item.bookedLessons),
            String(item.cancelledLessons),
          ])
        : [["No instructors", "-", "-", "-", "-"]],
      theme: "grid",
      styles: {
        fontSize: 9,
      },
    });

    const vehicleY =
      (doc as any).lastAutoTable.finalY + 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("Vehicle Usage", 20, vehicleY);

    autoTable(doc, {
      startY: vehicleY + 5,
      head: [[
        "Vehicle",
        "Total",
        "Completed",
        "Booked",
        "Cancelled",
      ]],
      body: vehicles.length
        ? vehicles.map((item) => [
            item.vehicle || "Not specified",
            String(item.totalLessons),
            String(item.completedLessons),
            String(item.bookedLessons),
            String(item.cancelledLessons),
          ])
        : [["No vehicles", "-", "-", "-", "-"]],
      theme: "grid",
      styles: {
        fontSize: 9,
      },
    });

    const pageCount = doc.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);

      const pageHeight =
        doc.internal.pageSize.getHeight();

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);

      doc.text(
        "DrivePro-SA - Driving School Management System",
        105,
        pageHeight - 15,
        { align: "center" }
      );

      doc.text(
        `Generated: ${new Date().toLocaleDateString("en-ZA")} | Page ${page} of ${pageCount}`,
        105,
        pageHeight - 9,
        { align: "center" }
      );
    }

    const fileName =
      `DrivePro-SA-Report-${report.startDate}-to-${report.endDate}.pdf`;

    doc.save(fileName);
  };

  // ========================================
  // TABLE STYLES
  // ========================================

  const headerCellSx = {
    bgcolor: "#f4f6fa",
    color: "#34425b",
    fontWeight: 800,
    whiteSpace: "nowrap",
    borderBottom: "1px solid #e4e9f1",
    py: 2,
  };

  const bodyCellSx = {
    color: "#34425b",
    py: 2,
    borderBottom: "1px solid #edf0f5",
  };

  // ========================================
  // PAGE
  // ========================================

  return (
    <Box
      sx={{
        p: {
          xs: 2,
          md: 3,
        },
        maxWidth: 1450,
        mx: "auto",
        bgcolor: "#f7f9fc",
        minHeight: "100%",
      }}
    >
      {/* PAGE HEADER */}

      <Card
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: 3,
          color: "#fff",
          background:
            "linear-gradient(115deg, #142b50 0%, #2455a2 100%)",
          overflow: "hidden",
        }}
      >
        <CardContent
          sx={{
            p: {
              xs: 2.5,
              md: 3.5,
            },
            "&:last-child": { pb: 3.5 },
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 54,
                  height: 54,
                  borderRadius: 2.5,
                  bgcolor: "rgba(255,255,255,0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AssessmentOutlinedIcon sx={{ fontSize: 31 }} />
              </Box>

              <Box>
                <Typography
                  variant="h4"
                  fontWeight={800}
                  sx={{
                    fontSize: {
                      xs: "1.7rem",
                      md: "2rem",
                    },
                  }}
                >
                  Reports & Analytics
                </Typography>

                <Typography
                  sx={{
                    mt: 0.5,
                    color: "rgba(255,255,255,0.78)",
                  }}
                >
                  Monitor your driving school's financial and operational performance.
                </Typography>
              </Box>
            </Stack>

            <Button
              variant="contained"
              startIcon={<PrintIcon />}
              onClick={handlePrint}
              disabled={!report || loading}
              sx={{
                bgcolor: "#fff",
                color: "#1d4788",
                fontWeight: 800,
                px: 2.5,
                py: 1.2,
                borderRadius: 2,
                "&:hover": { bgcolor: "#edf3ff" },
                "&.Mui-disabled": {
                  bgcolor: "rgba(255,255,255,0.4)",
                  color: "rgba(20,43,80,0.5)",
                },
              }}
            >
              Export PDF
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* REPORT FILTERS */}

      <Card
        elevation={0}
        sx={{
          mb: 3,
          border: "1px solid #e7ebf2",
          borderRadius: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 2.5 }}
          >
            <SearchIcon color="primary" />

            <Typography variant="h6" fontWeight={800} color="#17243b">
              Report Filters
            </Typography>
          </Stack>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                type="date"
                label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                slotProps={{
                  inputLabel: { shrink: true },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                type="date"
                label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                slotProps={{
                  inputLabel: { shrink: true },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 2 }}>
              <Button
                fullWidth
                variant="contained"
                onClick={loadReport}
                disabled={loading}
                sx={{
                  height: 56,
                  borderRadius: 2,
                  fontWeight: 800,
                  bgcolor: "#2455a2",
                  "&:hover": { bgcolor: "#193e7b" },
                }}
              >
                {loading ? "Loading..." : "Generate"}
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* ERROR */}

      {errorMessage && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
        >
          <strong>Report Error:</strong> {errorMessage}
        </Alert>
      )}

      {/* LOADING */}

      {loading && (
        <Card
          elevation={0}
          sx={{
            borderRadius: 3,
            border: "1px solid #e7ebf2",
            mb: 3,
          }}
        >
          <CardContent>
            <Stack alignItems="center" spacing={2} sx={{ py: 5 }}>
              <CircularProgress />
              <Typography color="text.secondary">
                Generating your report...
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* REPORT RESULTS */}

      {!loading && report && (
        <>
          {/* REPORT PERIOD */}

          <Paper
            elevation={0}
            sx={{
              mb: 3,
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #dce6f5",
              bgcolor: "#edf3fc",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1}
            >
              <Typography fontWeight={700} color="#1d4788">
                Report Period
              </Typography>

              <Chip
                label={`${report.startDate} to ${report.endDate}`}
                sx={{
                  bgcolor: "#fff",
                  color: "#1d4788",
                  fontWeight: 700,
                  border: "1px solid #d5e1f3",
                }}
              />
            </Stack>
          </Paper>

          {/* FINANCIAL SUMMARY */}

          <SectionHeader
            title="Financial Overview"
            subtitle="Income, payment activity and outstanding balances"
            icon={<PaymentsOutlinedIcon />}
          />

          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SummaryCard
                title="Total Income"
                value={money(report.totalIncome)}
                description="Payments recorded for the selected period"
                icon={<PaymentsOutlinedIcon />}
                color="#16865b"
                background="#e5f6ee"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SummaryCard
                title="Number of Payments"
                value={report.totalPayments}
                description="Total recorded payment transactions"
                icon={<AccountBalanceWalletOutlinedIcon />}
                color="#2855a6"
                background="#eaf1ff"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SummaryCard
                title="Outstanding Balance"
                value={money(report.outstandingBalance)}
                description="Outstanding student balances"
                icon={<AccountBalanceWalletOutlinedIcon />}
                color="#c47a18"
                background="#fff3df"
              />
            </Grid>
          </Grid>

          {/* STUDENT SUMMARY */}

          <SectionHeader
            title="Student Overview"
            subtitle="Student numbers and account activity"
            icon={<GroupsOutlinedIcon />}
          />

          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="Total Students"
                value={report.totalStudents}
                icon={<GroupsOutlinedIcon />}
                color="#2855a6"
                background="#eaf1ff"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="New Students"
                value={report.newStudents}
                description="During selected period"
                icon={<PersonAddAltOutlinedIcon />}
                color="#16865b"
                background="#e5f6ee"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="Active Students"
                value={report.activeStudents}
                icon={<SchoolOutlinedIcon />}
                color="#7652b5"
                background="#f0eaff"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="Students With Balance"
                value={report.studentsWithBalance}
                icon={<AccountBalanceWalletOutlinedIcon />}
                color="#c47a18"
                background="#fff3df"
              />
            </Grid>
          </Grid>

          {/* LESSON SUMMARY */}

          <SectionHeader
            title="Lesson Overview"
            subtitle="Lesson activity and completion statistics"
            icon={<EventAvailableOutlinedIcon />}
          />

          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="Total Lessons"
                value={report.totalLessons}
                icon={<EventAvailableOutlinedIcon />}
                color="#2855a6"
                background="#eaf1ff"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="Completed"
                value={report.completedLessons}
                icon={<CheckCircleOutlineIcon />}
                color="#16865b"
                background="#e5f6ee"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="Booked"
                value={report.bookedLessons}
                icon={<EventAvailableOutlinedIcon />}
                color="#c47a18"
                background="#fff3df"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SummaryCard
                title="Cancelled"
                value={report.cancelledLessons}
                icon={<CancelOutlinedIcon />}
                color="#c04444"
                background="#fdecec"
              />
            </Grid>
          </Grid>

          {/* ==================================
              PERFORMANCE CHARTS
          =================================== */}

          <SectionHeader
            title="Performance Analytics"
            subtitle="Visual breakdown of revenue, lessons, instructors and vehicles"
            icon={<AssessmentOutlinedIcon />}
          />

          <Grid container spacing={2.5} sx={{ mb: 4 }}>
            {/* CHART 1: REVENUE BY PAYMENT METHOD */}

            <Grid size={{ xs: 12, md: 6 }}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  border: "1px solid #e7ebf2",
                  borderRadius: 3,
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color="#17243b"
                  >
                    Revenue by Payment Method
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 3 }}
                  >
                    Income received through each payment method
                  </Typography>

                  {paymentMethods.length === 0 ? (
                    <Typography
                      color="text.secondary"
                      textAlign="center"
                      sx={{ py: 5 }}
                    >
                      No payment data available.
                    </Typography>
                  ) : (
                    paymentMethods.map((item, index) => {
                      const percentage =
                        maximumPayment > 0
                          ? Math.max(
                              0,
                              (Number(item.amount) / maximumPayment) * 100
                            )
                          : 0;

                      return (
                        <Box key={`${item.paymentMethod}-${index}`} sx={{ mb: 3 }}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            spacing={1}
                            sx={{ mb: 1 }}
                          >
                            <Typography fontWeight={700}>
                              {item.paymentMethod || "Not specified"}
                            </Typography>

                            <Typography
                              fontWeight={800}
                              color="#16865b"
                            >
                              {money(item.amount)}
                            </Typography>
                          </Stack>

                          <Box
                            sx={{
                              height: 13,
                              bgcolor: "#edf0f5",
                              borderRadius: 5,
                              overflow: "hidden",
                            }}
                          >
                            <Box
                              sx={{
                                width: `${percentage}%`,
                                height: "100%",
                                bgcolor: "#269B72",
                                borderRadius: 5,
                                transition: "width 0.4s ease",
                              }}
                            />
                          </Box>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            {item.count} payment(s)
                          </Typography>
                        </Box>
                      );
                    })
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Stack
                    direction="row"
                    justifyContent="space-between"
                  >
                    <Typography fontWeight={700}>
                      Total Income
                    </Typography>

                    <Typography fontWeight={800} color="#16865b">
                      {money(report.totalIncome)}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            {/* CHART 2: LESSON COMPLETION */}

            <Grid size={{ xs: 12, md: 6 }}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  border: "1px solid #e7ebf2",
                  borderRadius: 3,
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color="#17243b"
                  >
                    Lesson Completion Rate
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 3 }}
                  >
                    Distribution of lesson statuses
                  </Typography>

                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexDirection: "column",
                      py: 1,
                    }}
                  >
                    <Box
                      sx={{
                        position: "relative",
                        width: 180,
                        height: 180,
                        borderRadius: "50%",
                        background:
                          report.totalLessons > 0
                            ? `conic-gradient(
                                #269B72 0% ${completedPercentage}%,
                                #E5A33B ${completedPercentage}% ${completedPercentage + bookedPercentage}%,
                                #D9534F ${completedPercentage + bookedPercentage}% 100%
                              )`
                            : "#e9edf3",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Box
                        sx={{
                          width: 125,
                          height: 125,
                          borderRadius: "50%",
                          bgcolor: "#fff",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Typography
                          variant="h4"
                          fontWeight={800}
                          color="#17243b"
                        >
                          {completedPercentage.toFixed(0)}%
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Completed
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  <Stack spacing={1.5} sx={{ mt: 3 }}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 11, height: 11, bgcolor: "#269B72", borderRadius: 1 }} />
                        <Typography variant="body2">
                          Completed
                        </Typography>
                      </Stack>

                      <Typography fontWeight={700}>
                        {report.completedLessons}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 11, height: 11, bgcolor: "#E5A33B", borderRadius: 1 }} />
                        <Typography variant="body2">
                          Booked
                        </Typography>
                      </Stack>

                      <Typography fontWeight={700}>
                        {report.bookedLessons}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 11, height: 11, bgcolor: "#D9534F", borderRadius: 1 }} />
                        <Typography variant="body2">
                          Cancelled
                        </Typography>
                      </Stack>

                      <Typography fontWeight={700}>
                        {report.cancelledLessons}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    textAlign="center"
                  >
                    Total lessons: {report.totalLessons}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* CHART 3: INSTRUCTOR PERFORMANCE */}

            <Grid size={{ xs: 12, md: 6 }}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  border: "1px solid #e7ebf2",
                  borderRadius: 3,
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color="#17243b"
                  >
                    Instructor Performance
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 3 }}
                  >
                    Lesson distribution for each instructor
                  </Typography>

                  {instructors.length === 0 ? (
                    <Typography
                      color="text.secondary"
                      textAlign="center"
                      sx={{ py: 5 }}
                    >
                      No instructor data available.
                    </Typography>
                  ) : (
                    instructors.map((item, index) => (
                      <PerformanceBar
                        key={`${item.instructor}-${index}`}
                        label={item.instructor || "Not specified"}
                        completed={item.completedLessons}
                        booked={item.bookedLessons}
                        cancelled={item.cancelledLessons}
                        total={item.totalLessons}
                      />
                    ))
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Stack
                    direction="row"
                    spacing={2}
                    flexWrap="wrap"
                  >
                    <Typography variant="caption" color="#269B72">
                      ● Completed
                    </Typography>

                    <Typography variant="caption" color="#B47B20">
                      ● Booked
                    </Typography>

                    <Typography variant="caption" color="#D9534F">
                      ● Cancelled
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            {/* CHART 4: VEHICLE USAGE */}

            <Grid size={{ xs: 12, md: 6 }}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  border: "1px solid #e7ebf2",
                  borderRadius: 3,
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color="#17243b"
                  >
                    Vehicle Usage Comparison
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 3 }}
                  >
                    Total lessons recorded against each vehicle
                  </Typography>

                  {vehicles.length === 0 ? (
                    <Typography
                      color="text.secondary"
                      textAlign="center"
                      sx={{ py: 5 }}
                    >
                      No vehicle data available.
                    </Typography>
                  ) : (
                    vehicles.map((item, index) => {
                      const percentage =
                        maximumVehicleLessons > 0
                          ? (Number(item.totalLessons) / maximumVehicleLessons) * 100
                          : 0;

                      return (
                        <Box key={`${item.vehicle}-${index}`} sx={{ mb: 3 }}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            sx={{ mb: 1 }}
                          >
                            <Typography fontWeight={700}>
                              {item.vehicle || "Not specified"}
                            </Typography>

                            <Typography fontWeight={800} color="#2855a6">
                              {item.totalLessons} lessons
                            </Typography>
                          </Stack>

                          <Box
                            sx={{
                              height: 13,
                              bgcolor: "#edf0f5",
                              borderRadius: 5,
                              overflow: "hidden",
                            }}
                          >
                            <Box
                              sx={{
                                width: `${percentage}%`,
                                height: "100%",
                                bgcolor: "#3769b5",
                                borderRadius: 5,
                                transition: "width 0.4s ease",
                              }}
                            />
                          </Box>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Completed: {item.completedLessons} | Booked: {item.bookedLessons} | Cancelled: {item.cancelledLessons}
                          </Typography>
                        </Box>
                      );
                    })
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Stack
                    direction="row"
                    justifyContent="space-between"
                  >
                    <Typography fontWeight={700}>
                      Total Vehicle Lessons
                    </Typography>

                    <Typography fontWeight={800}>
                      {vehicles.reduce(
                        (sum, item) => sum + (Number(item.totalLessons) || 0),
                        0
                      )}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* ==================================
              PAYMENT METHOD TABLE
          =================================== */}

          <SectionHeader
            title="Payment Method Breakdown"
            subtitle="Payment transactions grouped by payment method"
            icon={<PaymentsOutlinedIcon />}
          />

          <ReportTable>
            <TableHead>
              <TableRow>
                <TableCell sx={headerCellSx}>
                  Payment Method
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Number of Payments
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Total Amount
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {paymentMethods.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                    No payments for selected period
                  </TableCell>
                </TableRow>
              ) : (
                paymentMethods.map((item, index) => (
                  <TableRow key={`${item.paymentMethod}-${index}`} hover>
                    <TableCell sx={bodyCellSx}>
                      <Typography fontWeight={600}>
                        {item.paymentMethod || "Not specified"}
                      </Typography>
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      {item.count}
                    </TableCell>

                    <TableCell
                      align="right"
                      sx={{
                        ...bodyCellSx,
                        fontWeight: 800,
                        color: "#16865b",
                      }}
                    >
                      {money(item.amount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </ReportTable>

          {/* ==================================
              INSTRUCTOR TABLE
          =================================== */}

          <SectionHeader
            title="Instructor Performance"
            subtitle="Lesson activity by instructor"
            icon={<GroupsOutlinedIcon />}
          />

          <ReportTable>
            <TableHead>
              <TableRow>
                <TableCell sx={headerCellSx}>
                  Instructor
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Total
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Completed
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Booked
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Cancelled
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {instructors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    No instructor lessons for selected period
                  </TableCell>
                </TableRow>
              ) : (
                instructors.map((item, index) => (
                  <TableRow key={`${item.instructor}-${index}`} hover>
                    <TableCell sx={bodyCellSx}>
                      <Typography fontWeight={600}>
                        {item.instructor || "Not specified"}
                      </Typography>
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      {item.totalLessons}
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      <Typography fontWeight={700} color="#16865b">
                        {item.completedLessons}
                      </Typography>
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      {item.bookedLessons}
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      <Typography color="#c04444">
                        {item.cancelledLessons}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </ReportTable>

          {/* ==================================
              VEHICLE TABLE
          =================================== */}

          <SectionHeader
            title="Vehicle Usage"
            subtitle="Lesson activity recorded against each vehicle"
            icon={<DirectionsCarOutlinedIcon />}
          />

          <ReportTable>
            <TableHead>
              <TableRow>
                <TableCell sx={headerCellSx}>
                  Vehicle
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Total
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Completed
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Booked
                </TableCell>

                <TableCell align="right" sx={headerCellSx}>
                  Cancelled
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {vehicles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    No vehicle lessons for selected period
                  </TableCell>
                </TableRow>
              ) : (
                vehicles.map((item, index) => (
                  <TableRow key={`${item.vehicle}-${index}`} hover>
                    <TableCell sx={bodyCellSx}>
                      <Typography fontWeight={600}>
                        {item.vehicle || "Not specified"}
                      </Typography>
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      {item.totalLessons}
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      <Typography fontWeight={700} color="#16865b">
                        {item.completedLessons}
                      </Typography>
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      {item.bookedLessons}
                    </TableCell>

                    <TableCell align="right" sx={bodyCellSx}>
                      <Typography color="#c04444">
                        {item.cancelledLessons}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </ReportTable>

          {/* REPORT FOOTER */}

          <Paper
            elevation={0}
            sx={{
              mt: 2,
              p: 2.5,
              borderRadius: 3,
              border: "1px solid #e7ebf2",
              bgcolor: "#fff",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1}
            >
              <Typography variant="body2" color="text.secondary">
                DrivePro-SA | Driving School Management System
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Report generated:{" "}
                {new Date().toLocaleDateString("en-ZA")}
              </Typography>
            </Stack>
          </Paper>
        </>
      )}
    </Box>
  );
}
