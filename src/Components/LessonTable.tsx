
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
  const isMobile = useMediaQuery("(max-width:600px)");

  const renderActions = (lesson: Lesson) => (
    <Stack direction="row" spacing={1}>
      <Button
        variant="contained"
        size="small"
        disabled={lesson.id === undefined}
        onClick={() => {
          if (lesson.id !== undefined) onEdit(lesson.id);
        }}
        sx={{
          textTransform: "none",
          flex: 1,
          minHeight: 34,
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
          flex: 1,
          minHeight: 34,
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
        sx={{ p: 3, textAlign: "center", width: "100%" }}
      >
        <Typography>No lessons found.</Typography>
      </Paper>
    );
  }

  // COMPACT MOBILE VIEW
  if (isMobile) {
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
              }}
            >
              <CardContent
                sx={{
                  p: 1.5,
                  "&:last-child": { pb: 1.5 },
                }}
              >
                {/* Student and status */}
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
                    sx={{ maxWidth: "45%", height: 26 }}
                  />
                </Stack>

                <Divider sx={{ mb: 1 }} />

                {/* Lesson information */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    columnGap: 2,
                    rowGap: 1,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary">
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
                    <Typography variant="caption" color="text.secondary">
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
                    <Typography variant="caption" color="text.secondary">
                      Lesson Date
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {lesson.lesson_date || "-"}
                    </Typography>
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary">
                      Lesson Time
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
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

  // DESKTOP AND TABLET VIEW
  return (
    <Paper
      elevation={0}
      sx={{
        width: "100%",
        overflowX: "auto",
        borderRadius: 2,
      }}
    >
      <Table
        size="small"
        sx={{
          width: "100%",
          minWidth: 850,
          "& th, & td": {
            px: 1.5,
            py: 1.5,
            fontSize: "0.8rem",
          },
          "& th": {
            fontWeight: 700,
            color: "#334155",
            backgroundColor: "#f8fafc",
            whiteSpace: "nowrap",
          },
        }}
      >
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
              <TableCell>{lesson.student}</TableCell>
              <TableCell>{lesson.instructor}</TableCell>
              <TableCell>{lesson.vehicle}</TableCell>
              <TableCell>{lesson.lesson_date}</TableCell>
              <TableCell>{lesson.lesson_time}</TableCell>
              <TableCell>{lesson.status}</TableCell>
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
