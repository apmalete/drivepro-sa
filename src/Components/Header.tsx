
import { useEffect, useState } from "react";
import {
  useMediaQuery,
  useTheme,
  Box,
  Typography,
  Avatar,
  Button,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";

import defaultLogo from "../assets/drivepro-logo.png";
import api from "../services/api";

type HeaderProps = {
  title: string;
};

function Header({ title }: HeaderProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const navigate = useNavigate();

  const [appLogo, setAppLogo] = useState(defaultLogo);

  useEffect(() => {
    let active = true;

    const loadAppLogo = async () => {
      try {
        let savedLogo = "";

        let user: {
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

        const logoURL = /^https?:\/\//i.test(savedLogo)
          ? savedLogo
          : `${baseURL}${savedLogo.startsWith("/") ? "" : "/"}${savedLogo}`;

        setAppLogo(
          `${logoURL}${logoURL.includes("?") ? "&" : "?"}v=${Date.now()}`
        );
      } catch (error) {
        console.error("Could not load the appropriate logo in Header:", error);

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

  let user: {
    fullname?: string;
    username?: string;
    role?: string;
  } = {};

  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch (error) {
    console.error("Error reading logged-in user:", error);
  }

  const today = new Date().toLocaleDateString("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const displayName =
    user.fullname?.trim() || user.username?.trim() || "Administrator";

  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <Box
      component="header"
      sx={{
        minHeight: isMobile ? 76 : 82,
        width: "100%",
        backgroundColor: "#FFFFFF",
        borderBottom: "1px solid #E8EDF4",
        boxShadow: "0 2px 12px rgba(16, 24, 40, 0.04)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        px: isMobile ? 1.5 : 3.5,
        py: 1,
        gap: 2,
        boxSizing: "border-box",
        position: "relative",
        zIndex: 10,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 1 : 2,
          minWidth: 0,
          flex: 1,
        }}
      >
        <Box
          component="img"
          src={appLogo}
          alt="DrivePro-SA Logo"
          onError={(event: React.SyntheticEvent<HTMLImageElement>) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = defaultLogo;
          }}
          sx={{
            width: isMobile ? 43 : 52,
            height: isMobile ? 43 : 52,
            objectFit: "contain",
            backgroundColor: "#FFFFFF",
            border: "1px solid #E8EDF4",
            borderRadius: "12px",
            p: "3px",
            boxSizing: "border-box",
            flexShrink: 0,
          }}
        />

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              color: "#172B4D",
              fontSize: isMobile ? "15px" : "21px",
              fontWeight: 750,
              lineHeight: 1.3,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </Typography>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.7,
              mt: 0.5,
            }}
          >
            <CalendarMonthOutlinedIcon
              sx={{
                color: "#2864D7",
                fontSize: isMobile ? 13 : 15,
              }}
            />

            <Typography
              sx={{
                color: "#7A869A",
                fontSize: isMobile ? "10px" : "12px",
                fontWeight: 500,
                whiteSpace: "nowrap",
              }}
            >
              {today}
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 1 : 2,
          flexShrink: 0,
        }}
      >
        <Button
          variant="outlined"
          size="small"
          startIcon={<DashboardOutlinedIcon />}
          onClick={() => navigate("/dashboard")}
          sx={{
            borderColor: "#D9E5FA",
            color: "#2864D7",
            borderRadius: 2,
            textTransform: "none",
            fontWeight: 700,
            minWidth: isMobile ? 38 : "auto",
            px: isMobile ? 1 : 1.8,
            "&:hover": {
              borderColor: "#2864D7",
              backgroundColor: "#F3F7FF",
            },
            "& .MuiButton-startIcon": {
              mr: isMobile ? 0 : 0.8,
            },
          }}
        >
          {!isMobile && "Dashboard"}
        </Button>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: isMobile ? 0.8 : 1.5,
            pl: isMobile ? 0 : 2,
            borderLeft: isMobile ? "none" : "1px solid #E8EDF4",
          }}
        >
          <Avatar
            sx={{
              width: isMobile ? 36 : 44,
              height: isMobile ? 36 : 44,
              backgroundColor: "#EAF1FF",
              color: "#2864D7",
              fontWeight: 750,
              fontSize: isMobile ? 15 : 18,
              border: "1px solid #D9E5FA",
            }}
          >
            {userInitial}
          </Avatar>

          {!isMobile && (
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  color: "#172B4D",
                  fontSize: "13px",
                  fontWeight: 700,
                  lineHeight: 1.4,
                  maxWidth: 190,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {displayName}
              </Typography>

              <Typography
                sx={{
                  color: "#8792A5",
                  fontSize: "11px",
                  mt: 0.3,
                  textTransform: "capitalize",
                }}
              >
                {user.role || "Administrator"}
              </Typography>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default Header;
