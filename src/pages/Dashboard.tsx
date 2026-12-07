
import { useCallback, useEffect, useState } from "react";

import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  CircularProgress,
  Stack,
  Divider,
  LinearProgress,
} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import UpcomingOutlinedIcon from "@mui/icons-material/UpcomingOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";

import Sidebar from "../Components/Sidebar";
import Header from "../Components/Header";
import QuickActions from "../Components/QuickActions";

import {
  getDashboard,
  getTodaysLessons,
} from "../services/dashboardService";

interface DashboardData {
  totalStudents: number;
  totalInstructors: number;
  totalVehicles: number;
  totalLessons: number;
  todayLessons: number;
  bookedLessons: number;
  completedLessons: number;
  cancelledLessons: number;
  upcomingLessons: number;
  monthlyIncome: number;
  outstandingBalance: number;
}

interface TodaysLesson {
  student: string;
  instructor: string;
  vehicle: string;
  lesson_time: string;
  status: string;
}

interface CurrentUser {
  fullname?: string;
  username?: string;
  role?: string;
  school_id?: number;
}

const C = {
  navy: "#172B4D",
  blue: "#3867E8",
  background: "#F5F7FB",
  white: "#FFFFFF",
  text: "#263449",
  muted: "#7B8798",
  border: "#E8EDF4",
  green: "#18A779",
  orange: "#E99A35",
  red: "#E45B65",
  purple: "#8665D8",
};

const emptyDashboard: DashboardData = {
  totalStudents: 0,
  totalInstructors: 0,
  totalVehicles: 0,
  totalLessons: 0,
  todayLessons: 0,
  bookedLessons: 0,
  completedLessons: 0,
  cancelledLessons: 0,
  upcomingLessons: 0,
  monthlyIncome: 0,
  outstandingBalance: 0,
};

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  accent: string;
  subtitle?: string;
}

function StatCard({
  title,
  value,
  icon,
  accent,
  subtitle,
}: StatCardProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: 3,
        border: `1px solid ${C.border}`,
        height: "100%",
        boxSizing: "border-box",
        transition: "0.2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 10px 28px rgba(30,50,90,0.07)",
        },
      }}
    >
      <Stack direction="row" justifyContent="space-between" spacing={1}>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              color: C.muted,
              fontSize: 13,
              fontWeight: 600,
              mb: 1.5,
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              color: C.navy,
              fontSize: { xs: 25, md: 29 },
              fontWeight: 800,
              lineHeight: 1.2,
              overflowWrap: "anywhere",
            }}
          >
            {value}
          </Typography>

          {subtitle && (
            <Typography sx={{ color: C.muted, fontSize: 11, mt: 1 }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        <Box
          sx={{
            width: 45,
            height: 45,
            borderRadius: 2.5,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: accent,
            backgroundColor: `${accent}15`,
            "& svg": { fontSize: 23 },
          }}
        >
          {icon}
        </Box>
      </Stack>
    </Paper>
  );
}

function Dashboard() {
  const [currentUser, setCurrentUser] = useState<CurrentUser>({});
  const [dashboard, setDashboard] =
    useState<DashboardData>(emptyDashboard);
  const [todaysLessons, setTodaysLessons] =
    useState<TodaysLesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        setCurrentUser(JSON.parse(storedUser) as CurrentUser);
      }
    } catch (error) {
      console.error("Error reading logged-in user:", error);
    }
  }, []);

  const role = String(currentUser.role || "").trim().toLowerCase();

  const isRestrictedRole =
    role.includes("instructor") || role.includes("student");

  const displayName =
    currentUser.fullname?.trim() ||
    currentUser.username?.trim() ||
    "there";

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const [dashboardData, lessonData] = await Promise.all([
        getDashboard(),
        getTodaysLessons(),
      ]);

      setDashboard(dashboardData);
      setTodaysLessons(lessonData);
    } catch (error) {
      console.error("Error loading dashboard:", error);
      setErrorMessage(
        "We could not load the latest dashboard information. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  const today = new Date().toLocaleDateString("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const formatMoney = (amount: number) =>
    `R ${Number(amount || 0).toLocaleString("en-ZA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const getStatusColor = (
    status: string
  ): "success" | "error" | "primary" | "warning" | "default" => {
    switch (String(status || "").trim().toLowerCase()) {
      case "completed":
        return "success";
      case "cancelled":
        return "error";
      case "booked":
        return "primary";
      case "upcoming":
        return "warning";
      default:
        return "default";
    }
  };

  const mainStats: StatCardProps[] = [
    {
      title: "Total Students",
      value: dashboard.totalStudents,
      icon: <PeopleAltOutlinedIcon />,
      accent: C.blue,
    },
    {
      title: "Instructors",
      value: dashboard.totalInstructors,
      icon: <SchoolOutlinedIcon />,
      accent: C.purple,
    },
    {
      title: "Vehicles",
      value: dashboard.totalVehicles,
      icon: <DirectionsCarOutlinedIcon />,
      accent: C.green,
    },
    {
      title: "Total Lessons",
      value: dashboard.totalLessons,
      icon: <CalendarMonthOutlinedIcon />,
      accent: C.orange,
    },
  ];

  const lessonStats: StatCardProps[] = [
    {
      title: "Today's Lessons",
      value: dashboard.todayLessons,
      icon: <AccessTimeOutlinedIcon />,
      accent: C.blue,
    },
    {
      title: "Booked Lessons",
      value: dashboard.bookedLessons,
      icon: <CalendarMonthOutlinedIcon />,
      accent: C.purple,
    },
    {
      title: "Completed",
      value: dashboard.completedLessons,
      icon: <CheckCircleOutlineIcon />,
      accent: C.green,
    },
    {
      title: "Cancelled",
      value: dashboard.cancelledLessons,
      icon: <CancelOutlinedIcon />,
      accent: C.red,
    },
    {
      title: "Upcoming",
      value: dashboard.upcomingLessons,
      icon: <UpcomingOutlinedIcon />,
      accent: C.orange,
    },
  ];

  const statusItems = [
    {
      label: "Completed lessons",
      value: dashboard.completedLessons,
      color: C.green,
    },
    {
      label: "Booked lessons",
      value: dashboard.bookedLessons,
      color: C.blue,
    },
    {
      label: "Upcoming lessons",
      value: dashboard.upcomingLessons,
      color: C.orange,
    },
    {
      label: "Cancelled lessons",
      value: dashboard.cancelledLessons,
      color: C.red,
    },
  ];

  const totalStatusLessons = statusItems.reduce(
    (total, item) => total + Math.max(0, Number(item.value) || 0),
    0
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: C.background,
      }}
    >
      <Sidebar />

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Header title="Dashboard Overview" />

        <Box
          component="main"
          sx={{
            width: "100%",
            maxWidth: 1800,
            mx: "auto",
            p: { xs: 2, md: 3 },
            boxSizing: "border-box",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={2}
            sx={{ mb: 3 }}
          >
            <Box>
              <Typography
                sx={{
                  color: C.navy,
                  fontWeight: 800,
                  fontSize: 24,
                }}
              >
                Welcome back, {displayName}
              </Typography>
              <Typography sx={{ color: C.muted, fontSize: 13, mt: 0.5 }}>
                Here is what's happening at your driving school today.
              </Typography>
            </Box>

            <Button
              variant="contained"
              startIcon={
                loading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <RefreshIcon />
                )
              }
              onClick={() => void loadAllData()}
              disabled={loading}
              sx={{
                backgroundColor: C.blue,
                borderRadius: 2,
                px: 2.5,
                py: 1.1,
                textTransform: "none",
                fontWeight: 700,
                boxShadow: "none",
                "&:hover": { backgroundColor: C.navy },
              }}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </Button>
          </Stack>

          {errorMessage && (
            <Paper
              elevation={0}
              sx={{
                p: 2,
                mb: 3,
                border: "1px solid #F2B8B8",
                borderRadius: 2,
              }}
            >
              <Typography color="error">{errorMessage}</Typography>
              <Button
                size="small"
                onClick={() => void loadAllData()}
                sx={{ mt: 1, textTransform: "none" }}
              >
                Try again
              </Button>
            </Paper>
          )}

          <Box sx={{ mb: 3 }}>
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              sx={{ mb: 2 }}
            >
              <DashboardIcon sx={{ color: C.blue }} />
              <Typography
                sx={{ color: C.navy, fontWeight: 800, fontSize: 17 }}
              >
                School Overview
              </Typography>
            </Stack>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                  xl: "repeat(4, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              {mainStats.map((stat) => (
                <Box key={stat.title} sx={{ minWidth: 0 }}>
                  <StatCard {...stat} />
                </Box>
              ))}
            </Box>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography
              sx={{ color: C.navy, fontWeight: 800, fontSize: 17, mb: 2 }}
            >
              Lesson Statistics
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                  lg: "repeat(3, minmax(0, 1fr))",
                  xl: "repeat(5, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              {lessonStats.map((stat) => (
                <Box key={stat.title} sx={{ minWidth: 0 }}>
                  <StatCard {...stat} />
                </Box>
              ))}
            </Box>
          </Box>

          {!isRestrictedRole && (
            <Box sx={{ mb: 3 }}>
              <Typography
                sx={{ color: C.navy, fontWeight: 800, fontSize: 17, mb: 2 }}
              >
                Financial Overview
              </Typography>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "repeat(2, minmax(0, 1fr))",
                  },
                  gap: 2,
                }}
              >
                <StatCard
                  title="Monthly Income"
                  value={formatMoney(dashboard.monthlyIncome)}
                  icon={<PaymentsOutlinedIcon />}
                  accent={C.green}
                  subtitle="Income recorded for the month"
                />

                <StatCard
                  title="Outstanding Balance"
                  value={formatMoney(dashboard.outstandingBalance)}
                  icon={<AccountBalanceWalletOutlinedIcon />}
                  accent={C.orange}
                  subtitle="Payments still outstanding"
                />
              </Box>
            </Box>
          )}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                lg: "minmax(0, 1.5fr) minmax(280px, 0.85fr)",
              },
              gap: 2,
              mb: 3,
              alignItems: "stretch",
            }}
          >
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                border: `1px solid ${C.border}`,
                borderRadius: 3,
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ mb: 2.5 }}
              >
                <TrendingUpIcon sx={{ color: C.blue }} />
                <Box>
                  <Typography sx={{ color: C.navy, fontWeight: 800 }}>
                    Lesson Status Overview
                  </Typography>
                  <Typography sx={{ color: C.muted, fontSize: 11 }}>
                    Breakdown of the current lesson figures
                  </Typography>
                </Box>
              </Stack>

              {statusItems.map((item) => {
                const percentage =
                  totalStatusLessons > 0
                    ? (Math.max(0, Number(item.value) || 0) /
                        totalStatusLessons) *
                      100
                    : 0;

                return (
                  <Box key={item.label} sx={{ mb: 2.5 }}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      sx={{ mb: 0.8 }}
                    >
                      <Typography sx={{ color: C.text, fontSize: 13 }}>
                        {item.label}
                      </Typography>
                      <Typography
                        sx={{
                          color: C.navy,
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        {item.value}
                      </Typography>
                    </Stack>

                    <LinearProgress
                      variant="determinate"
                      value={percentage}
                      sx={{
                        height: 8,
                        borderRadius: 5,
                        backgroundColor: "#EDF1F6",
                        "& .MuiLinearProgress-bar": {
                          backgroundColor: item.color,
                          borderRadius: 5,
                        },
                      }}
                    />
                  </Box>
                );
              })}
            </Paper>

            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                border: `1px solid ${C.border}`,
                borderRadius: 3,
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ mb: 2 }}
              >
                <BoltOutlinedIcon sx={{ color: C.orange }} />
                <Box>
                  <Typography sx={{ color: C.navy, fontWeight: 800 }}>
                    Quick Actions
                  </Typography>
                  <Typography sx={{ color: C.muted, fontSize: 11 }}>
                    Common school tasks
                  </Typography>
                </Box>
              </Stack>

              <QuickActions />
            </Paper>
          </Box>

          <Paper
            elevation={0}
            sx={{
              border: `1px solid ${C.border}`,
              borderRadius: 3,
              overflow: "hidden",
              backgroundColor: C.white,
            }}
          >
            <Box
              sx={{
                p: 2.5,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Box>
                <Typography sx={{ color: C.navy, fontWeight: 800 }}>
                  Today's Lessons
                </Typography>
                <Typography sx={{ color: C.muted, fontSize: 11, mt: 0.4 }}>
                  Scheduled driving sessions · {today}
                </Typography>
              </Box>

              <Chip
                label={`${todaysLessons.length} lessons`}
                size="small"
                sx={{
                  color: C.blue,
                  backgroundColor: "#EDF3FF",
                  fontWeight: 700,
                }}
              />
            </Box>

            <Divider sx={{ borderColor: C.border }} />

            <Box sx={{ overflowX: "auto" }}>
              <Table
                size="medium"
                sx={{
                  minWidth: 650,
                  "& .MuiTableCell-root": {
                    borderColor: C.border,
                    px: 2.5,
                    py: 1.7,
                  },
                }}
              >
                <TableHead>
                  <TableRow sx={{ backgroundColor: "#F8FAFD" }}>
                    {[
                      "Time",
                      "Student",
                      "Instructor",
                      "Vehicle",
                      "Status",
                    ].map((heading) => (
                      <TableCell key={heading}>
                        <Typography
                          sx={{
                            color: C.muted,
                            fontSize: 11,
                            fontWeight: 800,
                            textTransform: "uppercase",
                          }}
                        >
                          {heading}
                        </Typography>
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {todaysLessons.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                        <CalendarMonthOutlinedIcon
                          sx={{ fontSize: 35, color: "#AAB4C2", mb: 1 }}
                        />
                        <Typography sx={{ color: C.text, fontWeight: 700 }}>
                          No lessons scheduled
                        </Typography>
                        <Typography
                          sx={{ color: C.muted, fontSize: 12, mt: 0.5 }}
                        >
                          Today's lessons will appear here.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    todaysLessons.map((lesson, index) => (
                      <TableRow
                        key={`${lesson.student}-${lesson.lesson_time}-${index}`}
                        hover
                      >
                        <TableCell>
                          <Typography
                            sx={{ color: C.navy, fontWeight: 700, fontSize: 13 }}
                          >
                            {lesson.lesson_time || "-"}
                          </Typography>
                        </TableCell>
                        <TableCell>{lesson.student || "-"}</TableCell>
                        <TableCell>{lesson.instructor || "-"}</TableCell>
                        <TableCell>{lesson.vehicle || "-"}</TableCell>
                        <TableCell>
                          <Chip
                            label={lesson.status || "Unknown"}
                            color={getStatusColor(lesson.status)}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Box>
          </Paper>

          <Box sx={{ textAlign: "center", py: 3 }}>
            <Typography sx={{ color: C.muted, fontSize: 11 }}>
              DrivePro-SA · Driving School Management
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default Dashboard;
