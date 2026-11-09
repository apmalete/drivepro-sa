
import fs from "fs";
import db from "../database/database.js";

// =====================================================
// UPDATE LOGGED-IN SCHOOL ADMINISTRATOR'S LOGO
// =====================================================

export const updateMySchoolLogo = (req, res) => {
  const role = String(req.user?.role || "")
    .trim()
    .toLowerCase();

  const schoolId = Number(req.user?.school_id);

  // Only school administrators may change school logos.
  if (!["admin", "administrator"].includes(role)) {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }

    return res.status(403).json({
      success: false,
      message: "Only a school administrator can update the school logo.",
    });
  }

  if (!Number.isInteger(schoolId) || schoolId <= 0) {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }

    return res.status(403).json({
      success: false,
      message: "Your account is not linked to a valid school.",
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please select a logo image.",
    });
  }

  const logoPath = `/uploads/schools/${req.file.filename}`;

  db.run(
    "UPDATE schools SET logo = ? WHERE id = ?",
    [logoPath, schoolId],
    function (err) {
      if (err) {
        console.error("SCHOOL LOGO UPDATE ERROR:", err.message);

        fs.unlink(req.file.path, () => {});

        return res.status(500).json({
          success: false,
          message: "Could not save your school logo.",
        });
      }

      if (this.changes === 0) {
        fs.unlink(req.file.path, () => {});

        return res.status(404).json({
          success: false,
          message: "Your driving school could not be found.",
        });
      }

      return res.json({
        success: true,
        message: "Your school logo has been updated successfully.",
        logo: logoPath,
      });
    }
  );
};
