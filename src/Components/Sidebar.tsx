
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Box,
  Typography,
  IconButton,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import DirectionsCarRoundedIcon from "@mui/icons-material/DirectionsCarRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import QuizRoundedIcon from "@mui/icons-material/QuizRounded";

import defaultLogo from "../assets/drivepro-logo.png";
import api from "../services/api";

const NAVY = "#0B1930";
const BLUE = "#1769E8";
const WHITE = "#FFFFFF";
const MUTED = "#A9B8CE";

export default function Sidebar() {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [appLogo, setAppLogo] = useState(defaultLogo);

  // LOAD SCHOOL OR SYSTEM LOGO
  useEffect(() => {
    let active = true;

    const loadAppLogo = async () => {
      try {
        let savedLogo = "";

        let storedUser: {
          role?: string;
          school_id?: number | string;
        } | null = null;

        try {
          const rawUser = localStorage.getItem("user");
          storedUser = rawUser ? JSON.parse(rawUser) : null;
        } catch {
          storedUser = null;
        }

        const role = String(storedUser?.role || "")
          .trim()
          .toLowerCase();

        if (role === "system administrator") {
          const response = await api.get("/app-logo");
          savedLogo = response.data?.appLogo || "";
        } else {
          const response = await api.get("/my-school-logo");
          savedLogo = response.data?.logo || "";
        }

        if (!active) return;

        if (!savedLogo) {
          setAppLogo(defaultLogo);
          return;
        }

        const baseURL = (
          api.defaults.baseURL || "http://localhost:5000"
        )
          .replace(/\/api\/?$/, "")
          .replace(/\/$/, "");

        const logoUrl = /^https?:\/\//i.test(savedLogo)
          ? savedLogo
          : `${baseURL}${savedLogo.startsWith("/") ? "" : "/"}${savedLogo}`;

        setAppLogo(
          `${logoUrl}${logoUrl.includes("?") ? "&" : "?"}v=${Date.now()}`
        );
      } catch (error) {
        console.error("Could not load the appropriate logo:", error);

        if (active) {
          setAppLogo(defaultLogo);
        }
      }
    };

    loadAppLogo();

    const handleLogoChanged = () => {
      loadAppLogo();
    };

    window.addEventListener("appLogoChanged", handleLogoChanged);
    window.addEventListener("schoolLogoChanged", handleLogoChanged);

    return () => {
      active = false;
      window.removeEventListener("appLogoChanged", handleLogoChanged);
      window.removeEventListener("schoolLogoChanged", handleLogoChanged);
    };
  }, []);

  // LOGGED-IN USER
  let user: {
    fullname?: string;
    username?: string;
    role?: string;
    school_id?: number | string;
  } | null = null;

  try {
    const storedUser = localStorage.getItem("user");
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    user = null;
  }

  const role = String(user?.role || "").trim().toLowerCase();

  const isStudent = role === "student";
  const isInstructor = role === "instructor";
  const isReceptionist = role === "receptionist";

  const isAdministrator =
    role === "administrator" ||
    role === "admin" ||
    role === "system administrator";

  const closeMobileMenu = () => setMobileOpen(false);

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    sessionStorage.clear();

    navigate("/", { replace: true });
  };

  // NAVIGATION STYLE
  const getNavStyle = ({ isActive }: { isActive: boolean }) => ({
    display: "flex",
    alignItems: "center",
    gap: "14px",
    textDecoration: "none",
    color: WHITE,
    padding: "13px 16px",
    marginBottom: "7px",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: isActive ? 700 : 500,
    backgroundColor: isActive ? BLUE : "transparent",
    boxShadow: isActive
      ? "0 5px 15px rgba(23,105,232,0.28)"
      : "none",
    transition: "all 0.2s ease",
  });

  // NAVIGATION LINK
  const renderLink = (
    to: string,
    label: string,
    icon: React.ReactNode
  ) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/dashboard" || to === "/student-dashboard"}
      style={getNavStyle}
      onClick={closeMobileMenu}
      className="drivepro-sidebar-link"
    >
      <Box
        component="span"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 23,
          flexShrink: 0,
          "& .MuiSvgIcon-root": {
            fontSize: 21,
          },
        }}
      >
        {icon}
      </Box>

      <span>{label}</span>
    </NavLink>
  );

  // SIDEBAR CONTENT
  const sidebarContent = (
    <>
      {/* BRANDING */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          mb: 4,
          px: 0.5,
          pt: 0.5,
        }}
      >
        <Box
          component="img"
          src={appLogo}
          alt="DrivePro-SA logo"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = defaultLogo;
          }}
          sx={{
            width: 58,
            height: 58,
            objectFit: "contain",
            backgroundColor: WHITE,
            borderRadius: "14px",
            p: "5px",
            boxSizing: "border-box",
            flexShrink: 0,
          }}
        />

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              color: WHITE,
              fontWeight: 800,
              fontSize: "19px",
              lineHeight: 1.2,
              letterSpacing: "-0.4px",
            }}
          >
            DrivePro-SA
          </Typography>

          <Typography
            sx={{
              color: MUTED,
              fontSize: "11px",
              mt: 0.5,
              lineHeight: 1.4,
            }}
          >
            Driving School Management
          </Typography>
        </Box>
      </Box>

      {/* MAIN MENU */}
      <Typography
        sx={{
          color: "#91A6C5",
          fontSize: "10px",
          fontWeight: 800,
          letterSpacing: "1.5px",
          px: 1.5,
          mb: 1.5,
        }}
      >
        MAIN MENU
      </Typography>

      {isStudent ? (
        <>
          {renderLink(
            "/student-dashboard",
            "Dashboard",
            <DashboardRoundedIcon />
          )}

          {renderLink(
            "/student-lessons",
            "My Lessons",
            <CalendarMonthRoundedIcon />
          )}

          {renderLink(
            "/student-test-bookings",
            "My Tests",
            <AssignmentRoundedIcon />
          )}

          {renderLink(
            "/learner-licence-test",
            "Learner's Licence Practice",
            <QuizRoundedIcon />
          )}

          {renderLink(
            "/student-profile",
            "My Profile",
            <PersonRoundedIcon />
          )}

          {renderLink(
            "/student-payments",
            "My Payments",
            <PaymentsRoundedIcon />
          )}
        </>
      ) : (
        <>
          {renderLink(
            "/dashboard",
            "Dashboard",
            <DashboardRoundedIcon />
          )}

          {(isAdministrator || isReceptionist || isInstructor) && (
            <>
              {renderLink(
                "/students",
                "Students",
                <SchoolRoundedIcon />
              )}

              {renderLink(
                "/student-progress",
                "Student Progress",
                <TrendingUpRoundedIcon />
              )}

              {renderLink(
                "/lessons",
                "Lesson Bookings",
                <CalendarMonthRoundedIcon />
              )}

              {renderLink(
                "/lesson-booking-requests",
                "Public Lesson Requests",
                <CalendarMonthRoundedIcon />
              )}

              {renderLink(
                "/test-bookings",
                "Test Bookings",
                <AssignmentRoundedIcon />
              )}

              {renderLink(
                "/vehicles",
                "Vehicles",
                <DirectionsCarRoundedIcon />
              )}
            </>
          )}

          {(isAdministrator || isReceptionist) && (
            <>
              {renderLink(
                "/instructors",
                "Instructors",
                <GroupsRoundedIcon />
              )}

              {renderLink(
                "/payments",
                "Payments",
                <PaymentsRoundedIcon />
              )}

              {renderLink(
                "/reports",
                "Reports",
                <BarChartRoundedIcon />
              )}
            </>
          )}

          {isAdministrator && (
            <>
              {renderLink(
                "/users",
                "Users",
                <PeopleRoundedIcon />
              )}

              {renderLink(
                "/settings",
                "Settings",
                <SettingsRoundedIcon />
              )}
            </>
          )}

          {role === "system administrator" &&
            renderLink(
              "/schools",
              "Schools",
              <SchoolRoundedIcon />
            )}
        </>
      )}

      {/* USER ACCOUNT AND LOGOUT */}
      <Box sx={{ mt: "auto", pt: 3 }}>
        <Box
          sx={{
            borderTop: "1px solid rgba(255,255,255,0.13)",
            pt: 2,
          }}
        >
          <Typography
            sx={{
              color: "#91A6C5",
              fontSize: "10px",
              fontWeight: 800,
              letterSpacing: "1.5px",
              px: 1,
              mb: 1.5,
            }}
          >
            ACCOUNT
          </Typography>

          <Box
            sx={{
              backgroundColor: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.10)",
              borderRadius: "13px",
              p: 1.75,
              mb: 1.5,
              overflowWrap: "anywhere",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                mb: 1.5,
              }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  backgroundColor: WHITE,
                  color: NAVY,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <PersonRoundedIcon />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    color: WHITE,
                    fontWeight: 700,
                    fontSize: "13px",
                    overflowWrap: "anywhere",
                  }}
                >
                  {user?.fullname || user?.username || "User"}
                </Typography>

                <Typography
                  sx={{
                    color: MUTED,
                    fontSize: "11px",
                    textTransform: "capitalize",
                  }}
                >
                  {user?.role || "User"}
                </Typography>
              </Box>
            </Box>

            <Typography sx={{ color: MUTED, fontSize: "11px" }}>
              Username: {user?.username || "-"}
            </Typography>

            <Typography
              sx={{
                color: MUTED,
                fontSize: "11px",
                mt: 0.5,
              }}
            >
              School ID: {user?.school_id ?? "-"}
            </Typography>
          </Box>

          <Box
            component="button"
            onClick={handleLogout}
            sx={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "11px",
              py: 1.4,
              px: 2,
              backgroundColor: "#C93645",
              color: WHITE,
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              transition: "background-color 0.2s ease",
              "&:hover": {
                backgroundColor: "#A92332",
              },
            }}
          >
            <LogoutRoundedIcon fontSize="small" />
            Logout
          </Box>
        </Box>
      </Box>
    </>
  );

  return (
    <>
      {/* MOBILE MENU BUTTON */}
      {!mobileOpen && (
        <Box
          sx={{
            display: { xs: "block", md: "none" },
            position: "fixed",
            top: 12,
            left: 12,
            zIndex: 1201,
          }}
        >
          <IconButton
            aria-label="Open navigation menu"
            onClick={() => setMobileOpen(true)}
            sx={{
              backgroundColor: NAVY,
              color: WHITE,
              width: 46,
              height: 46,
              boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
              "&:hover": {
                backgroundColor: BLUE,
              },
            }}
          >
            <MenuIcon />
          </IconButton>
        </Box>
      )}

      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <Box
          onClick={closeMobileMenu}
          sx={{
            display: { xs: "block", md: "none" },
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(5,15,30,0.65)",
            zIndex: 1199,
          }}
        />
      )}

      {/* SIDEBAR */}
      <Box
        component="aside"
        sx={{
          width: { xs: mobileOpen ? 285 : 0, md: 285 },
          minWidth: { xs: mobileOpen ? 285 : 0, md: 285 },
          height: "100vh",
          minHeight: "100vh",
          position: { xs: "fixed", md: "sticky" },
          top: 0,
          left: 0,
          zIndex: 1200,
          overflowY: "auto",
          overflowX: "hidden",
          backgroundColor: NAVY,
          backgroundImage:
            "linear-gradient(180deg, #0B1930 0%, #102A50 60%, #153A68 100%)",
          color: WHITE,
          p: { xs: mobileOpen ? 2.5 : 0, md: 2.5 },
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          transition:
            "width 0.25s ease, min-width 0.25s ease, padding 0.25s ease",
          boxShadow: {
            xs: mobileOpen
              ? "5px 0 20px rgba(0,0,0,0.25)"
              : "none",
            md: "3px 0 16px rgba(10,25,48,0.12)",
          },
          ...(mobileOpen
            ? {}
            : {
                "@media (max-width:899.95px)": {
                  visibility: "hidden",
                  padding: 0,
                },
              }),
          "& .drivepro-sidebar-link:hover": {
            backgroundColor: "rgba(255,255,255,0.10)",
            transform: "translateX(3px)",
          },
          "& .drivepro-sidebar-link[aria-current='page']": {
            backgroundColor: BLUE,
            boxShadow: "0 5px 15px rgba(23,105,232,0.28)",
          },
        }}
      >
        {/* MOBILE CLOSE BUTTON */}
        <Box
          sx={{
            display: { xs: "flex", md: "none" },
            justifyContent: "flex-end",
            mb: 1,
          }}
        >
          <IconButton
            aria-label="Close navigation menu"
            onClick={closeMobileMenu}
            sx={{ color: WHITE }}
          >
            <CloseIcon />
          </IconButton>
        </Box>

        {sidebarContent}
      </Box>
    </>
  );
}
