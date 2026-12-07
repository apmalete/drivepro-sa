
import type { ReactNode } from "react";
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Settings from "./pages/Settings";
import LearnerLicenceTest from "./pages/LearnerLicenceTest";
import Sidebar from "./Components/Sidebar";
import Header from "./Components/Header";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import StudentProgress from "./pages/StudentProgress";
import Lessons from "./pages/LessonBookings";
import LessonBookingRequests from "./pages/LessonBookingRequests";
import TestBookings from "./pages/TestBookings";
import Instructors from "./pages/Instructors";
import Vehicles from "./pages/Vehicles";
import Users from "./pages/Users";
import Payments from "./pages/Payments";
import Reports from "./pages/Reports";
import Schools from "./pages/Schools";
import PublicLessonBooking from "./pages/PublicLessonBooking";
import PrivacyPolicy from "./pages/PrivacyPolicy";

import StudentDashboard from "./pages/StudentDashboard";
import StudentLessons from "./pages/StudentLessons";
import StudentTestBookings from "./pages/StudentTestBookings";
import StudentProfile from "./pages/StudentProfile";
import StudentPayments from "./pages/StudentPayments";

type UserRole =
  | "Administrator"
  | "Admin"
  | "System Administrator"
  | "Receptionist"
  | "Instructor"
  | "Student";

interface CurrentUser {
  role?: string;
  school_id?: number | string;
  schoolId?: number | string;
  [key: string]: unknown;
}

// ==========================================
// CURRENT USER
// ==========================================

const getCurrentUser = (): CurrentUser | null => {
  const storedUser = localStorage.getItem("user");

  if (!storedUser) return null;

  try {
    return JSON.parse(storedUser) as CurrentUser;
  } catch (error) {
    console.error("ERROR READING USER:", error);
    return null;
  }
};

const getUserRole = (role?: string): string =>
  String(role || "").trim().toLowerCase();

const isLoggedIn = (): boolean =>
  localStorage.getItem("loggedIn") === "true" &&
  getCurrentUser() !== null;

// ==========================================
// SHARED APPLICATION LAYOUT
// ==========================================

function AppLayout({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        width: "100%",
        background: "#F5F7FB",
      }}
    >
      <Sidebar />

      <div
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Header title={title} />

        <main
          style={{
            flex: 1,
            minWidth: 0,
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

// ==========================================
// PROTECTED ROUTES
// ==========================================

function ProtectedRoute({
  children,
}: {
  children: ReactNode;
}) {
  if (!isLoggedIn()) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

// ==========================================
// ROLE PERMISSIONS
// ==========================================

function RoleRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: ReactNode;
}) {
  const user = getCurrentUser();

  if (
    localStorage.getItem("loggedIn") !== "true" ||
    !user
  ) {
    return <Navigate to="/" replace />;
  }

  const currentRole = getUserRole(user.role);

  const hasPermission = allowedRoles.some(
    (allowedRole) =>
      getUserRole(allowedRole) === currentRole
  );

  if (!hasPermission) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ==========================================
// STUDENT ROUTE
// ==========================================

function StudentRoute({
  children,
}: {
  children: ReactNode;
}) {
  const user = getCurrentUser();

  if (
    localStorage.getItem("loggedIn") !== "true" ||
    !user
  ) {
    return <Navigate to="/" replace />;
  }

  if (getUserRole(user.role) !== "student") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ==========================================
// APPLICATION ROUTES
// ==========================================

export default function App() {
  return (
    <Routes>
      {/* LOGIN */}

      <Route
        path="/"
        element={<Login />}
      />

      {/* MAIN DASHBOARD
          Dashboard already has its own Sidebar and Header.
      */}

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {/* STUDENT PAGES */}

      <Route
        path="/student-dashboard"
        element={
          <StudentRoute>
            <AppLayout title="Student Dashboard">
              <StudentDashboard />
            </AppLayout>
          </StudentRoute>
        }
      />

      <Route
        path="/student-lessons"
        element={
          <StudentRoute>
            <AppLayout title="My Lessons">
              <StudentLessons />
            </AppLayout>
          </StudentRoute>
        }
      />

      <Route
        path="/student-test-bookings"
        element={
          <StudentRoute>
            <AppLayout title="My Test Bookings">
              <StudentTestBookings />
            </AppLayout>
          </StudentRoute>
        }
      />

      <Route
        path="/student-profile"
        element={
          <StudentRoute>
            <AppLayout title="My Profile">
              <StudentProfile />
            </AppLayout>
          </StudentRoute>
        }
      />

      <Route
        path="/student-payments"
        element={
          <StudentRoute>
            <AppLayout title="My Payments">
              <StudentPayments />
            </AppLayout>
          </StudentRoute>
        }
      />

      {/* STUDENT PROGRESS */}

      <Route
        path="/student-progress"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Instructor",
              "Receptionist",
            ]}
          >
            <AppLayout title="Student Progress">
              <StudentProgress />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* STUDENTS */}

      <Route
        path="/students"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
              "Instructor",
            ]}
          >
            <AppLayout title="Student Management">
              <Students />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* LESSON BOOKINGS */}

      <Route
        path="/lessons"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
              "Instructor",
            ]}
          >
            <AppLayout title="Lesson Bookings">
              <Lessons />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* PUBLIC LESSON REQUESTS */}

      <Route
        path="/lesson-booking-requests"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
            ]}
          >
            <AppLayout title="Public Lesson Requests">
              <LessonBookingRequests />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* TEST BOOKINGS */}

      <Route
        path="/test-bookings"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
              "Instructor",
            ]}
          >
            <AppLayout title="Test Bookings">
              <TestBookings />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* INSTRUCTORS */}

      <Route
        path="/instructors"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
            ]}
          >
            <AppLayout title="Instructor Management">
              <Instructors />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* VEHICLES */}

      <Route
        path="/vehicles"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
              "Instructor",
            ]}
          >
            <AppLayout title="Vehicle Management">
              <Vehicles />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* USERS */}

      <Route
        path="/users"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
            ]}
          >
            <AppLayout title="User Management">
              <Users />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* PAYMENTS */}

      <Route
        path="/payments"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
            ]}
          >
            <AppLayout title="Payments">
              <Payments />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* REPORTS */}

      <Route
        path="/reports"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Receptionist",
            ]}
          >
            <AppLayout title="Reports">
              <Reports />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* SCHOOLS */}

      <Route
        path="/schools"
        element={
          <RoleRoute
            allowedRoles={["System Administrator"]}
          >
            <AppLayout title="School Management">
              <Schools />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* SETTINGS */}

      <Route
        path="/settings"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
            ]}
          >
            <AppLayout title="Settings">
              <Settings />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* LEARNER LICENCE TEST */}

      <Route
        path="/learner-licence-test"
        element={
          <RoleRoute
            allowedRoles={[
              "System Administrator",
              "Administrator",
              "Admin",
              "Instructor",
              "Receptionist",
              "Student",
            ]}
          >
            <AppLayout title="Learner Licence Practice">
              <LearnerLicenceTest />
            </AppLayout>
          </RoleRoute>
        }
      />

      {/* PUBLIC PRIVACY POLICY */}

      <Route
        path="/privacy-policy"
        element={<PrivacyPolicy />}
      />

      {/* PUBLIC BOOKING: ALL SCHOOLS */}

      <Route
        path="/book-lesson"
        element={<PublicLessonBooking />}
      />

      {/* PUBLIC BOOKING: ONE SPECIFIC SCHOOL */}

      <Route
        path="/book-lesson/:bookingCode"
        element={<PublicLessonBooking />}
      />

      {/* FALLBACK */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}
