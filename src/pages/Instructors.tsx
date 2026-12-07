
import { useEffect, useState } from "react";

import SearchBar from "../Components/SearchBar";
import InstructorForm from "../Components/InstructorForm";
import InstructorTable from "../Components/InstructorTable";

import {
  getInstructors,
  addInstructor,
  updateInstructor,
  deleteInstructor,
  type Instructor,
} from "../services/instructorService";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import RefreshIcon from "@mui/icons-material/Refresh";
import GroupsIcon from "@mui/icons-material/Groups";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";

const surface = {
  borderRadius: 3,
  border: "1px solid #e5eaf2",
  boxShadow: "0 3px 15px rgba(20,40,80,0.04)",
};

function Instructors() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [search, setSearch] = useState("");
  const [editingInstructor, setEditingInstructor] =
    useState<Instructor | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // LOAD INSTRUCTORS
  async function loadInstructors() {
    setLoading(true);
    setError("");

    try {
      const data = await getInstructors();
      setInstructors(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("LOAD INSTRUCTORS ERROR:", error);
      setError("Could not load instructors. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadInstructors();
  }, []);

  // SAVE INSTRUCTOR
  async function saveInstructor(instructor: Instructor) {
    setError("");
    setNotice("");

    try {
      if (instructor.id) {
        await updateInstructor(instructor.id, instructor);
        setNotice("Instructor updated successfully.");
      } else {
        await addInstructor(instructor);
        setNotice("Instructor added successfully.");
      }

      setEditingInstructor(null);
      await loadInstructors();
    } catch (error: any) {
      console.error("SAVE INSTRUCTOR ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      setError(
        error.response?.data?.message ||
        "The instructor could not be saved."
      );
    }
  }

  // EDIT INSTRUCTOR
  function editInstructor(id: number) {
    const instructor = instructors.find(item => item.id === id);

    if (!instructor) return;

    setEditingInstructor(instructor);
  }

  // DELETE INSTRUCTOR
  async function handleDeleteInstructor(id: number) {
    if (!window.confirm("Delete this instructor?")) return;

    setError("");
    setNotice("");

    try {
      await deleteInstructor(id);

      if (editingInstructor?.id === id) {
        setEditingInstructor(null);
      }

      setNotice("Instructor deleted successfully.");
      await loadInstructors();
    } catch (error: any) {
      console.error("DELETE INSTRUCTOR ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      setError(
        error.response?.data?.message ||
        "The instructor could not be deleted."
      );
    }
  }

  // SEARCH
  const searchTerm = search.trim().toLowerCase();

  const filteredInstructors = instructors.filter(instructor =>
    (instructor.name || "").toLowerCase().includes(searchTerm) ||
    (instructor.phone || "").toLowerCase().includes(searchTerm)
  );

  // PAGE CONTENT
  return (
    <Box
      sx={{
        minHeight: "100%",
        width: "100%",
        bgcolor: "#f4f7fb",
        py: { xs: 2, md: 3 },
      }}
    >
      <Box
        sx={{
          p: { xs: 2, md: 4 },
          width: "100%",
          maxWidth: 1600,
          mx: "auto",
          boxSizing: "border-box",
        }}
      >
        {/* PAGE HEADER */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          sx={{ mb: 4 }}
        >
          <Box>
            <Typography
              variant="h4"
              fontWeight={800}
              color="#172b4d"
            >
              Instructors
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 0.8 }}>
              Manage your driving instructors and their contact information.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => void loadInstructors()}
            disabled={loading}
            sx={{ borderRadius: 2, px: 2 }}
          >
            Refresh
          </Button>
        </Stack>

        {/* ALERTS */}
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {notice && (
          <Alert
            severity="success"
            sx={{ mb: 2 }}
            onClose={() => setNotice("")}
          >
            {notice}
          </Alert>
        )}

        {/* SUMMARY */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
            },
            gap: 2,
            mb: 3,
          }}
        >
          <Paper sx={{ ...surface, p: 2.5 }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Total instructors
                </Typography>

                <Typography
                  variant="h4"
                  fontWeight={800}
                  color="#173b70"
                  sx={{ mt: 1 }}
                >
                  {instructors.length}
                </Typography>
              </Box>

              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: 2,
                  bgcolor: "#173b7015",
                  color: "#173b70",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <GroupsIcon />
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ ...surface, p: 2.5 }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Search results
                </Typography>

                <Typography
                  variant="h4"
                  fontWeight={800}
                  color="#16834b"
                  sx={{ mt: 1 }}
                >
                  {filteredInstructors.length}
                </Typography>
              </Box>

              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: 2,
                  bgcolor: "#16834b15",
                  color: "#16834b",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PersonAddAlt1Icon />
              </Box>
            </Stack>
          </Paper>
        </Box>

        {/* INSTRUCTOR FORM */}
        <Paper
          sx={{
            ...surface,
            p: { xs: 2, md: 3 },
            mb: 3,
          }}
        >
          <Typography
            variant="h6"
            fontWeight={800}
            color="#172b4d"
            sx={{ mb: 1 }}
          >
            {editingInstructor ? "Edit instructor" : "Add instructor"}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2.5 }}
          >
            Enter instructor details or select an existing instructor to edit.
          </Typography>

          <InstructorForm
            onSave={saveInstructor}
            editingInstructor={editingInstructor}
          />
        </Paper>

        {/* INSTRUCTOR LIST */}
        <Paper
          sx={{
            ...surface,
            p: { xs: 2, md: 3 },
            minWidth: 0,
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              mb: 2.5,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            <Box>
              <Typography
                variant="h6"
                fontWeight={800}
                color="#172b4d"
              >
                Instructor list
              </Typography>

              <Typography variant="body2" color="text.secondary">
                {filteredInstructors.length} instructor(s) found
              </Typography>
            </Box>
          </Box>

          <Box sx={{ mb: 2 }}>
            <SearchBar
              search={search}
              setSearch={setSearch}
            />
          </Box>

          {loading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                p: 7,
              }}
            >
              <CircularProgress />
            </Box>
          ) : filteredInstructors.length === 0 ? (
            <Box sx={{ textAlign: "center", p: 6 }}>
              <GroupsIcon sx={{ fontSize: 42, color: "#94a3b8" }} />

              <Typography fontWeight={700} sx={{ mt: 2 }}>
                No instructors found
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 1 }}
              >
                Add an instructor or change your search.
              </Typography>
            </Box>
          ) : (
            <Box sx={{ width: "100%", overflowX: "auto" }}>
              <InstructorTable
                instructors={filteredInstructors}
                onEdit={editInstructor}
                onDelete={handleDeleteInstructor}
              />
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
}

export default Instructors;
