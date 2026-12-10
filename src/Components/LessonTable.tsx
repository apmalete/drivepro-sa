
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Paper,
  Button,
  Stack,
  Typography,
  Box,
  Card,
  CardContent,
  Divider,
  Chip,
  useMediaQuery,
} from "@mui/material";

type Lesson = {
  id?: number;
  student: string;
  instructor: string;
  vehicle: string;
  lesson_date: string;
  lesson_time: string;
  status: string;
};

type LessonTableProps = {
  lessons: Lesson[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
};

function LessonTable({
  lessons,
  onEdit,
  onDelete,
}: LessonTableProps) {
  // Use cards on phones and smaller tablets.
  const isCompact = useMediaQuery("(max-width:900px)");

  const renderActions = (lesson: Lesson) => (
    <Stack
      direction="row"
      spacing={0.5}
      justifyContent="center"
      sx={{ width: "100%" }}
    >
      <Button
        variant="contained"
        size="small"
        disabled={lesson.id === undefined}
        onClick={() => {
          if (lesson.id !== undefined) onEdit(lesson.id);
        }}
        sx={{
          textTransform: "none",
          minWidth: 0,
          px: 1,
          fontSize: "0.75rem",
          flex: 1,
        }}
      >
        Edit
      </Button>

      <Button
        variant="outlined"
        color="error"
        size="small"
        disabled={lesson.id === undefined}
        onClick={() => {
          if (lesson.id !== undefined) onDelete(lesson.id);
        }}
        sx={{
          textTransform: "none",
          minWidth: 0,
          px: 1,
          fontSize: "0.75rem",
          flex: 1,
        }}
      >
        Delete
      </Button>
    </Stack>
  );

  if (lessons.length === 0) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: 3,
          textAlign: "center",
          width: "100%",
        }}
      >
        <Typography>No lessons found.</Typography>
      </Paper>
    );
  }

  // ==========================================
  // COMPACT MOBILE AND TABLET VIEW
  // ==========================================

  if (isCompact) {
    return (
      <Box sx={{ width: "100%", minWidth: 0 }}>
        <Stack spacing={1.25}>
          {lessons.map((lesson, index) => (
            <Card
              key={lesson.id ?? index}
              elevation={0}
              sx={{
                border: "1px solid #e2e8f0",
                borderRadius: 2,
                width: "100%",
                minWidth: 0,
              }}
            >
              <CardContent
                sx={{
                  p: 1.5,
                  "&:last-child": { pb: 1.5 },
                }}
              >
                {/* STUDENT AND STATUS */}

                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={1}
                  mb={1}
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Student
                    </Typography>

                    <Typography
                      fontWeight={700}
                      fontSize="0.95rem"
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      {lesson.student || "-"}
                    </Typography>
                  </Box>

                  <Chip
                    label={lesson.status || "Not specified"}
                    size="small"
                    color={
                      lesson.status?.toLowerCase() === "completed"
                        ? "success"
                        : "primary"
                    }
                    sx={{
                      maxWidth: "45%",
                      height: 26,
                    }}
                  />
                </Stack>

                <Divider sx={{ mb: 1 }} />

                {/* LESSON DETAILS */}

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                    columnGap: 2,
                    rowGap: 1,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Instructor
                    </Typography>

                    <Typography
                      variant="body2"
                      fontWeight={600}
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      {lesson.instructor || "-"}
                    </Typography>
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Vehicle
                    </Typography>

                    <Typography
                      variant="body2"
                      fontWeight={600}
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      {lesson.vehicle || "-"}
                    </Typography>
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Lesson Date
                    </Typography>

                    <Typography
                      variant="body2"
                      fontWeight={600}
                    >
                      {lesson.lesson_date || "-"}
                    </Typography>
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Lesson Time
                    </Typography>

                    <Typography
                      variant="body2"
                      fontWeight={600}
                    >
                      {lesson.lesson_time || "-"}
                    </Typography>
                  </Box>
                </Box>

                <Divider sx={{ my: 1 }} />

                {renderActions(lesson)}
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Box>
    );
  }

  // ==========================================
  // DESKTOP TABLE - NO HORIZONTAL SCROLL
  // ==========================================

  return (
    <Paper
      elevation={0}
      sx={{
        width: "100%",
        minWidth: 0,
        overflow: "hidden",
        borderRadius: 2,
      }}
    >
      <Table
        size="small"
        sx={{
          width: "100%",
          tableLayout: "fixed",
          borderCollapse: "collapse",

          "& th, & td": {
            px: 0.75,
            py: 1.25,
            fontSize: "0.78rem",
            verticalAlign: "middle",
            overflowWrap: "anywhere",
            wordBreak: "normal",
          },

          "& th": {
            fontWeight: 700,
            color: "#334155",
            backgroundColor: "#f8fafc",
            whiteSpace: "normal",
          },
        }}
      >
        <colgroup>
          <col style={{ width: "17%" }} />
          <col style={{ width: "16%" }} />
          <col style={{ width: "14%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "9%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "19%" }} />
        </colgroup>

        <TableHead>
          <TableRow>
            <TableCell>Student</TableCell>
            <TableCell>Instructor</TableCell>
            <TableCell>Vehicle</TableCell>
            <TableCell>Date</TableCell>
            <TableCell>Time</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Actions</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {lessons.map((lesson, index) => (
            <TableRow key={lesson.id ?? index} hover>
              <TableCell>{lesson.student || "-"}</TableCell>
              <TableCell>{lesson.instructor || "-"}</TableCell>
              <TableCell>{lesson.vehicle || "-"}</TableCell>
              <TableCell>{lesson.lesson_date || "-"}</TableCell>
              <TableCell>{lesson.lesson_time || "-"}</TableCell>
              <TableCell>{lesson.status || "-"}</TableCell>

              <TableCell align="center">
                {renderActions(lesson)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}

export default LessonTable;
