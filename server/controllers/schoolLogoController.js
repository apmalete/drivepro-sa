
import fs from "fs";
import db from "../database/database.js";

// =====================================================
// ROLE AND SCHOOL HELPERS
// =====================================================

const getRole = (req) =>
  String(req.user?.role || "").trim().toLowerCase();

const getSchoolId = (req) => Number(req.user?.school_id);

const deleteUploadedFile = (req) => {
  if (req.file?.path) {
    fs.unlink(req.file.path, () => {});
  }
};

// =====================================================
// SUBMIT SCHOOL LOGO FOR APPROVAL
// =====================================================

export const submitSchoolLogo = (req, res) => {
  const role = getRole(req);
  const schoolId = getSchoolId(req);

  if (!["admin", "administrator"].includes(role)) {
    deleteUploadedFile(req);
    return res.status(403).json({
      success: false,
      message: "Only a school administrator can submit a logo.",
    });
  }

  if (!Number.isInteger(schoolId) || schoolId <= 0) {
    deleteUploadedFile(req);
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

  db.get(
    `SELECT id FROM school_logo_requests
     WHERE school_id = ? AND status = 'Pending'
     LIMIT 1`,
    [schoolId],
    (checkError, pendingRequest) => {
      if (checkError) {
        deleteUploadedFile(req);
        return res.status(500).json({
          success: false,
          message: "Could not check existing logo submissions.",
        });
      }

      if (pendingRequest) {
        deleteUploadedFile(req);
        return res.status(409).json({
          success: false,
          message: "Your school already has a logo awaiting approval.",
        });
      }

      db.run(
        `INSERT INTO school_logo_requests
          (school_id, logo_path, status, submitted_by)
         VALUES (?, ?, 'Pending', ?)`,
        [schoolId, logoPath, Number(req.user.id)],
        function (insertError) {
          if (insertError) {
            console.error("SCHOOL LOGO SUBMISSION ERROR:", insertError.message);
            deleteUploadedFile(req);

            return res.status(500).json({
              success: false,
              message: "Could not submit your school logo.",
            });
          }

          return res.status(201).json({
            success: true,
            message: "Your school logo has been submitted for approval.",
            requestId: this.lastID,
          });
        }
      );
    }
  );
};

// =====================================================
// GET LOGGED-IN SCHOOL'S LATEST LOGO REQUEST
// =====================================================

export const getMySchoolLogoRequest = (req, res) => {
  const role = getRole(req);
  const schoolId = getSchoolId(req);

  if (!["admin", "administrator"].includes(role)) {
    return res.status(403).json({
      success: false,
      message: "School administrator access required.",
    });
  }

  if (!Number.isInteger(schoolId) || schoolId <= 0) {
    return res.status(403).json({
      success: false,
      message: "Your account is not linked to a valid school.",
    });
  }

  db.get(
    `SELECT id, logo_path, status, submitted_at,
            reviewed_at, rejection_reason
     FROM school_logo_requests
     WHERE school_id = ?
     ORDER BY id DESC
     LIMIT 1`,
    [schoolId],
    (err, request) => {
      if (err) {
        console.error("SCHOOL LOGO REQUEST ERROR:", err.message);

        return res.status(500).json({
          success: false,
          message: "Could not load your logo submission.",
        });
      }

      return res.json({
        success: true,
        request: request || null,
      });
    }
  );
};

// =====================================================
// GET ALL SCHOOL LOGO REQUESTS - SYSTEM ADMINISTRATOR
// =====================================================

export const getSchoolLogoRequests = (req, res) => {
  if (getRole(req) !== "system administrator") {
    return res.status(403).json({
      success: false,
      message: "System Administrator access required.",
    });
  }

  db.all(
    `SELECT r.id, r.school_id, r.logo_path, r.status,
            r.submitted_by, r.reviewed_by, r.submitted_at,
            r.reviewed_at, r.rejection_reason,
            s.schoolName
     FROM school_logo_requests r
     LEFT JOIN schools s ON s.id = r.school_id
     ORDER BY
       CASE WHEN r.status = 'Pending' THEN 0 ELSE 1 END,
       r.submitted_at DESC`,
    [],
    (err, requests) => {
      if (err) {
        console.error("GET SCHOOL LOGO REQUESTS ERROR:", err.message);

        return res.status(500).json({
          success: false,
          message: "Could not load school logo requests.",
        });
      }

      return res.json({
        success: true,
        requests: requests || [],
      });
    }
  );
};

// =====================================================
// APPROVE OR REJECT SCHOOL LOGO
// =====================================================

export const reviewSchoolLogoRequest = (req, res) => {
  if (getRole(req) !== "system administrator") {
    return res.status(403).json({
      success: false,
      message: "System Administrator access required.",
    });
  }

  const requestId = Number(req.params.id);
  const action = String(req.body?.action || "").trim().toLowerCase();
  const rejectionReason = String(
    req.body?.rejection_reason || ""
  ).trim();

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid logo request ID.",
    });
  }

  if (!["approved", "rejected"].includes(action)) {
    return res.status(400).json({
      success: false,
      message: "Action must be approved or rejected.",
    });
  }

  if (action === "rejected" && !rejectionReason) {
    return res.status(400).json({
      success: false,
      message: "Please provide a rejection reason.",
    });
  }

  db.get(
    `SELECT * FROM school_logo_requests
     WHERE id = ?`,
    [requestId],
    (findError, request) => {
      if (findError) {
        return res.status(500).json({
          success: false,
          message: "Could not retrieve the logo request.",
        });
      }

      if (!request) {
        return res.status(404).json({
          success: false,
          message: "Logo request not found.",
        });
      }

      if (request.status !== "Pending") {
        return res.status(409).json({
          success: false,
          message: "This logo request has already been reviewed.",
        });
      }

      if (action === "rejected") {
        return db.run(
          `UPDATE school_logo_requests
           SET status = 'Rejected',
               reviewed_by = ?,
               reviewed_at = CURRENT_TIMESTAMP,
               rejection_reason = ?
           WHERE id = ? AND status = 'Pending'`,
          [Number(req.user.id), rejectionReason, requestId],
          function (updateError) {
            if (updateError) {
              return res.status(500).json({
                success: false,
                message: "Could not reject the logo request.",
              });
            }

            if (this.changes === 0) {
              return res.status(409).json({
                success: false,
                message: "This request has already been reviewed.",
              });
            }

            return res.json({
              success: true,
              message: "School logo submission rejected.",
            });
          }
        );
      }

      // Approve: update the active school logo and request
      // together, so a failed update cannot partially approve it.
      db.serialize(() => {
        db.run("BEGIN IMMEDIATE");

        db.run(
          `UPDATE schools SET logo = ? WHERE id = ?`,
          [request.logo_path, request.school_id],
          function (schoolError) {
            if (schoolError || this.changes === 0) {
              return db.run("ROLLBACK", () => {
                res.status(500).json({
                  success: false,
                  message: "Could not update the school's active logo.",
                });
              });
            }

            db.run(
              `UPDATE school_logo_requests
               SET status = 'Approved',
                   reviewed_by = ?,
                   reviewed_at = CURRENT_TIMESTAMP,
                   rejection_reason = NULL
               WHERE id = ? AND status = 'Pending'`,
              [Number(req.user.id), requestId],
              function (requestError) {
                if (requestError || this.changes === 0) {
                  return db.run("ROLLBACK", () => {
                    res.status(500).json({
                      success: false,
                      message: "Could not complete logo approval.",
                    });
                  });
                }

                db.run("COMMIT", (commitError) => {
                  if (commitError) {
                    return db.run("ROLLBACK", () => {
                      res.status(500).json({
                        success: false,
                        message: "Could not save logo approval.",
                      });
                    });
                  }

                  return res.json({
                    success: true,
                    message: "School logo approved successfully.",
                    logo: request.logo_path,
                  });
                });
              }
            );
          }
        );
      });
    }
  );
};
