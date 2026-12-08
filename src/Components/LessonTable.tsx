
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
          tableLayout: "fixed",
          "& th, & td": {
            px: 1,
            py: 1.5,
            fontSize: "0.78rem",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          },
          "& th": {
            fontWeight: 700,
            color: "#334155",
            backgroundColor: "#f8fafc",
          },
        }}
      >
        <colgroup>
          <col style={{ width: "15%" }} />
          <col style={{ width: "15%" }} />
          <col style={{ width: "15%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "11%" }} />
          <col style={{ width: "22%" }} />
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
          {lessons.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} align="center">
                <Typography sx={{ py: 3 }}>
                  No lessons found.
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            lessons.map((lesson) => (
              <TableRow key={lesson.id} hover>
                <TableCell title={lesson.student}>
                  {lesson.student}
                </TableCell>

                <TableCell title={lesson.instructor}>
                  {lesson.instructor}
                </TableCell>

                <TableCell title={lesson.vehicle}>
                  {lesson.vehicle}
                </TableCell>

                <TableCell title={lesson.lesson_date}>
                  {lesson.lesson_date}
                </TableCell>

                <TableCell>{lesson.lesson_time}</TableCell>

                <TableCell title={lesson.status}>
                  {lesson.status}
                </TableCell>

                <TableCell align="center">
                  <Stack
                    direction="row"
                    spacing={0.5}
                    justifyContent="center"
                    alignItems="center"
                  >
                    <Button
                      variant="contained"
                      size="small"
                      color="primary"
                      disabled={lesson.id === undefined}
                      onClick={() => {
                        if (lesson.id !== undefined) {
                          onEdit(lesson.id);
                        }
                      }}
                      sx={{
                        minWidth: 0,
                        px: 1,
                        py: 0.5,
                        fontSize: "0.7rem",
                        textTransform: "none",
                      }}
                    >
                      Edit
                    </Button>

                    <Button
                      variant="outlined"
                      size="small"
                      color="error"
                      disabled={lesson.id === undefined}
                      onClick={() => {
                        if (lesson.id !== undefined) {
                          onDelete(lesson.id);
                        }
                      }}
                      sx={{
                        minWidth: 0,
                        px: 1,
                        py: 0.5,
                        fontSize: "0.7rem",
                        textTransform: "none",
                      }}
                    >
                      Delete
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Paper>
  );
}

export default LessonTable;
