
import { useEffect, useState } from "react";
import axios from "axios";
import api from "../services/api";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DirectionsCarRoundedIcon from "@mui/icons-material/DirectionsCarRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

const skills = [
  "Moving off and stopping",
  "Gear control",
  "Turning and observation",
  "Reversing",
  "Parking",
  "Mirrors and signalling",
];

const statuses = [
  "Not Assessed",
  "Needs Practice",
  "Improving",
  "Competent",
];

type Student = {
  id: number;
  studentNo?: string | number;
  fullname: string;
};

type SkillProgress = {
  status: string;
  comments: string;
};

type Assessment = {
  skill: string;
  status?: string;
  comments?: string;
};

type MessageType = "success" | "error" | "info" | "warning";

function getList<T>(data: any, keys: string[] = []): T[] {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
}

const emptyProgress = (): Record<string, SkillProgress> => {
  const result: Record<string, SkillProgress> = {};

  skills.forEach((skill) => {
    result[skill] = {
      status: "Not Assessed",
      comments: "",
    };
  });

  return result;
};

const statusColor = (
  status: string
): "success" | "warning" | "info" | "default" => {
  switch (status) {
    case "Competent":
      return "success";
    case "Needs Practice":
      return "warning";
    case "Improving":
      return "info";
    default:
      return "default";
  }
};

export default function StudentProgress() {
  const [students, setStudents] = useState<Student[]>([]);
  const [studentId, setStudentId] = useState("");
  const [progress, setProgress] =
    useState<Record<string, SkillProgress>>(emptyProgress());

  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] =
    useState<MessageType>("info");

  const token = localStorage.getItem("token");

  const headers = {
    Authorization: `Bearer ${token || ""}`,
  };

  // LOAD STUDENTS USING THE CONFIGURED DRIVEPRO API

  const loadStudents = async () => {
    setLoadingStudents(true);
    setMessage("");

    if (!token) {
      setStudents([]);
      setMessage("Your session has expired. Please log in again.");
      setMessageType("error");
      setLoadingStudents(false);
      return;
    }

    try {
      const response = await api.get("/students", { headers });

      const list = getList<Student>(response.data, [
        "students",
        "data",
      ]).filter(
        (student) =>
          student &&
          Number.isFinite(Number(student.id)) &&
          String(student.fullname || "").trim()
      );

      setStudents(list);

      if (list.length === 0) {
        setMessage(
          "No students were returned for this school. Please check the school's registered students and account access."
        );
        setMessageType("warning");
      }
    } catch (error) {
      console.error("Could not load students:", error);

      setStudents([]);

      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401
      ) {
        setMessage("Your session has expired. Please log in again.");
      } else if (
        axios.isAxiosError(error) &&
        error.response?.status === 403
      ) {
        setMessage(
          "Your account cannot access the student list. Check your school assignment and permissions."
        );
      } else {
        setMessage(
          "Could not load students from the server. Please try again."
        );
      }

      setMessageType("error");
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  // LOAD A STUDENT'S SAVED ASSESSMENTS

  useEffect(() => {
    let cancelled = false;

    const loadProgress = async () => {
      if (!studentId) {
        setProgress(emptyProgress());
        return;
      }

      setLoadingProgress(true);
      setMessage("");

      const initialProgress = emptyProgress();

      try {
        const response = await api.get(
          `/student-progress/student/${studentId}`,
          { headers }
        );

        const assessments = getList<Assessment>(response.data, [
          "assessments",
          "progress",
          "data",
        ]);

        assessments.forEach((assessment) => {
          if (skills.includes(assessment.skill)) {
            initialProgress[assessment.skill] = {
              status: statuses.includes(assessment.status || "")
                ? assessment.status!
                : "Not Assessed",
              comments: assessment.comments || "",
            };
          }
        });

        if (!cancelled) {
          setProgress(initialProgress);

          setMessage(
            assessments.length
              ? "Saved assessment information loaded."
              : "No saved assessments found for this student yet."
          );

          setMessageType("info");
        }
      } catch (error) {
        console.error("Could not load student progress:", error);

        if (!cancelled) {
          setProgress(initialProgress);
          setMessage(
            "Could not load assessments. Please check your access and try again."
          );
          setMessageType("error");
        }
      } finally {
        if (!cancelled) {
          setLoadingProgress(false);
        }
      }
    };

    loadProgress();

    return () => {
      cancelled = true;
    };
  }, [studentId]);

  // UPDATE ASSESSMENT

  const updateSkill = (
    skill: string,
    field: "status" | "comments",
    value: string
  ) => {
    setProgress((previous) => ({
      ...previous,
      [skill]: {
        ...(previous[skill] || {
          status: "Not Assessed",
          comments: "",
        }),
        [field]: value,
      },
    }));
  };

  // SAVE ASSESSMENTS

  const handleSave = async () => {
    if (!studentId) {
      setMessage("Please select a student first.");
      setMessageType("error");
      return;
    }

    if (!token) {
      setMessage("Your session has expired. Please log in again.");
      setMessageType("error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      for (const skill of skills) {
        const item = progress[skill] || {
          status: "Not Assessed",
          comments: "",
        };

        await api.post(
          "/student-progress",
          {
            student_id: Number(studentId),
            skill,
            status: item.status,
            comments: item.comments,
          },
          { headers }
        );
      }

      setMessage("All assessments saved successfully.");
      setMessageType("success");
    } catch (error) {
      console.error("Could not save assessments:", error);

      const errorMessage =
        axios.isAxiosError(error) &&
        typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "Could not save all assessments. Please try again.";

      setMessage(errorMessage);
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  // PROGRESS SUMMARY

  const competentCount = skills.filter(
    (skill) => progress[skill]?.status === "Competent"
  ).length;

  const improvingCount = skills.filter(
    (skill) => progress[skill]?.status === "Improving"
  ).length;

  const practiceCount = skills.filter(
    (skill) => progress[skill]?.status === "Needs Practice"
  ).length;

  const completionPercentage = Math.round(
    (competentCount / skills.length) * 100
  );

  const selectedStudent = students.find(
    (student) => String(student.id) === studentId
  );

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: "#F3F6FC",
        p: { xs: 2, md: 3 },
        boxSizing: "border-box",
      }}
    >
      <Box sx={{ maxWidth: 1250, mx: "auto" }}>

        {/* PAGE HEADER */}

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", md: "center" },
            flexWrap: "wrap",
            gap: 2,
            mb: 3,
          }}
        >
          <Box>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Avatar
                sx={{
                  bgcolor: "#E8EEFF",
                  color: "#3563E9",
                  width: 48,
                  height: 48,
                  borderRadius: 3,
                }}
              >
                <TrendingUpRoundedIcon />
              </Avatar>

              <Box>
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 800,
                    color: "#172B4D",
                    fontSize: { xs: 23, md: 30 },
                  }}
                >
                  Student Progress
                </Typography>

                <Typography color="text.secondary" fontSize={13}>
                  Driving assessments and learner development
                </Typography>
              </Box>
            </Stack>
          </Box>

          <Button
            variant="outlined"
            startIcon={<RefreshRoundedIcon />}
            onClick={loadStudents}
            disabled={loadingStudents}
            sx={{
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
            }}
          >
            Refresh Students
          </Button>
        </Box>

        {/* STUDENT SELECTION */}

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            mb: 3,
            borderRadius: 3,
            border: "1px solid #E2E8F0",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" mb={2}>
            <SchoolRoundedIcon sx={{ color: "#3563E9" }} />

            <Typography fontWeight={800} color="#172B4D">
              Select Student
            </Typography>
          </Stack>

          <FormControl fullWidth>
            <InputLabel id="student-select-label">
              Select Registered Student
            </InputLabel>

            <Select
              labelId="student-select-label"
              value={studentId}
              label="Select Registered Student"
              onChange={(event) => setStudentId(event.target.value)}
              disabled={loadingStudents || students.length === 0}
              sx={{ borderRadius: 2 }}
            >
              {students.map((student) => (
                <MenuItem
                  key={student.id}
                  value={String(student.id)}
                >
                  {student.fullname} — Student No. {student.studentNo || "N/A"}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {loadingStudents && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
              <CircularProgress size={25} />
            </Box>
          )}

          {!loadingStudents && students.length === 0 && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              {message || "No students are currently available."}
            </Alert>
          )}

          {message && !studentId && students.length > 0 && (
            <Alert severity={messageType} sx={{ mt: 2 }}>
              {message}
            </Alert>
          )}
        </Paper>

        {/* SELECTED STUDENT CONTENT */}

        {studentId && (
          <>
            {/* STUDENT INFORMATION */}

            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                mb: 3,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
              }}
            >
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
                flexWrap="wrap"
              >
                <Avatar
                  sx={{
                    width: 55,
                    height: 55,
                    bgcolor: "#E8EEFF",
                    color: "#3563E9",
                    fontWeight: 800,
                  }}
                >
                  {selectedStudent?.fullname?.charAt(0).toUpperCase()}
                </Avatar>

                <Box>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color="#172B4D"
                  >
                    {selectedStudent?.fullname}
                  </Typography>

                  <Typography color="text.secondary" fontSize={13}>
                    Student No: {selectedStudent?.studentNo || "N/A"}
                  </Typography>
                </Box>
              </Stack>
            </Paper>

            {/* SUMMARY CARDS */}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, 1fr)",
                  lg: "repeat(4, 1fr)",
                },
                gap: 2,
                mb: 3,
              }}
            >
              {[
                {
                  title: "Total Skills",
                  value: skills.length,
                  color: "#3563E9",
                  icon: <DashboardRoundedIcon />,
                },
                {
                  title: "Competent",
                  value: competentCount,
                  color: "#0F9F6E",
                  icon: <CheckCircleRoundedIcon />,
                },
                {
                  title: "Improving",
                  value: improvingCount,
                  color: "#8B5CF6",
                  icon: <TrendingUpRoundedIcon />,
                },
                {
                  title: "Needs Practice",
                  value: practiceCount,
                  color: "#EA8A19",
                  icon: <DirectionsCarRoundedIcon />,
                },
              ].map((item) => (
                <Paper
                  key={item.title}
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    border: "1px solid #E2E8F0",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Box>
                      <Typography
                        fontSize={13}
                        color="text.secondary"
                        fontWeight={600}
                      >
                        {item.title}
                      </Typography>

                      <Typography
                        variant="h4"
                        fontWeight={800}
                        color="#172B4D"
                        sx={{ mt: 1 }}
                      >
                        {item.value}
                      </Typography>
                    </Box>

                    <Avatar
                      sx={{
                        bgcolor: `${item.color}15`,
                        color: item.color,
                        borderRadius: 2,
                      }}
                    >
                      {item.icon}
                    </Avatar>
                  </Stack>
                </Paper>
              ))}
            </Box>

            {/* OVERALL PROGRESS */}

            <Paper
              elevation={0}
              sx={{
                p: 3,
                mb: 3,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                mb={2}
              >
                <Typography fontWeight={800} color="#172B4D">
                  Overall Driving Progress
                </Typography>

                <Typography
                  fontWeight={800}
                  color="#3563E9"
                  fontSize={20}
                >
                  {completionPercentage}%
                </Typography>
              </Stack>

              <LinearProgress
                variant="determinate"
                value={completionPercentage}
                sx={{
                  height: 11,
                  borderRadius: 10,
                  bgcolor: "#E8EDF5",
                  "& .MuiLinearProgress-bar": {
                    borderRadius: 10,
                    bgcolor: "#3563E9",
                  },
                }}
              />

              <Typography
                color="text.secondary"
                fontSize={12}
                sx={{ mt: 1 }}
              >
                {competentCount} of {skills.length} driving skills marked competent
              </Typography>
            </Paper>

            {/* SKILLS */}

            <Box sx={{ mb: 2 }}>
              <Typography
                variant="h6"
                fontWeight={800}
                color="#172B4D"
              >
                Driving Skills Assessment
              </Typography>

              <Typography color="text.secondary" fontSize={13}>
                Update each skill's assessment status and instructor comments.
              </Typography>
            </Box>

            {loadingProgress ? (
              <Paper
                elevation={0}
                sx={{
                  p: 5,
                  textAlign: "center",
                  borderRadius: 3,
                  border: "1px solid #E2E8F0",
                }}
              >
                <CircularProgress />
                <Typography color="text.secondary" sx={{ mt: 2 }}>
                  Loading student assessments...
                </Typography>
              </Paper>
            ) : (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "repeat(2, 1fr)",
                  },
                  gap: 2,
                }}
              >
                {skills.map((skill, index) => (
                  <Paper
                    key={skill}
                    elevation={0}
                    sx={{
                      p: 2.5,
                      borderRadius: 3,
                      border: "1px solid #E2E8F0",
                      transition: "0.2s",
                      "&:hover": {
                        borderColor: "#B7C8F8",
                        boxShadow: "0 5px 18px rgba(23,43,77,0.06)",
                      },
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={2}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          sx={{
                            width: 34,
                            height: 34,
                            bgcolor: "#E8EEFF",
                            color: "#3563E9",
                            fontSize: 14,
                            fontWeight: 800,
                          }}
                        >
                          {index + 1}
                        </Avatar>

                        <Typography
                          fontWeight={800}
                          color="#172B4D"
                          fontSize={14}
                        >
                          {skill}
                        </Typography>
                      </Stack>

                      <Chip
                        label={
                          progress[skill]?.status || "Not Assessed"
                        }
                        color={statusColor(
                          progress[skill]?.status || "Not Assessed"
                        )}
                        size="small"
                        sx={{ fontWeight: 700 }}
                      />
                    </Stack>

                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <InputLabel id={`status-${index}`}>
                        Assessment Status
                      </InputLabel>

                      <Select
                        labelId={`status-${index}`}
                        value={
                          progress[skill]?.status || "Not Assessed"
                        }
                        label="Assessment Status"
                        onChange={(event) =>
                          updateSkill(
                            skill,
                            "status",
                            event.target.value
                          )
                        }
                        sx={{ borderRadius: 2 }}
                      >
                        {statuses.map((status) => (
                          <MenuItem key={status} value={status}>
                            {status}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <TextField
                      fullWidth
                      multiline
                      minRows={2}
                      label="Instructor Comments"
                      placeholder="Enter assessment notes..."
                      value={progress[skill]?.comments || ""}
                      onChange={(event) =>
                        updateSkill(
                          skill,
                          "comments",
                          event.target.value
                        )
                      }
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                        },
                      }}
                    />
                  </Paper>
                ))}
              </Box>
            )}

            {/* SAVE */}

            <Paper
              elevation={0}
              sx={{
                p: 2,
                mt: 3,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 2,
                flexWrap: "wrap",
              }}
            >
              <Box>
                <Typography fontWeight={800} color="#172B4D">
                  Save Student Assessments
                </Typography>

                <Typography fontSize={12} color="text.secondary">
                  Save all six driving skill assessments.
                </Typography>
              </Box>

              <Button
                variant="contained"
                size="large"
                startIcon={
                  saving ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <SaveRoundedIcon />
                  )
                }
                onClick={handleSave}
                disabled={saving || loadingProgress}
                sx={{
                  px: 4,
                  py: 1.3,
                  borderRadius: 2,
                  bgcolor: "#3563E9",
                  fontWeight: 800,
                  textTransform: "none",
                  "&:hover": {
                    bgcolor: "#244BC4",
                  },
                }}
              >
                {saving ? "Saving Assessments..." : "Save Assessments"}
              </Button>
            </Paper>

            {message && (
              <Alert severity={messageType} sx={{ mt: 2 }}>
                {message}
              </Alert>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}