import db from "../database/database.js";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storageRoot =
  process.env.NODE_ENV === "production"
    ? "/app/data/private-declarations"
    : path.join(__dirname, "..", "private-declarations");

const documentVersion = "1.0";

const getSchoolId = (req) => {
  const id = Number(req.user?.school_id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const getRole = (req) =>
  String(req.user?.role || "").trim().toLowerCase();

const canManage = (req) =>
  ["administrator", "admin", "system administrator", "receptionist"].includes(
    getRole(req)
  );

const ensureTable = (callback) => {
  db.run(
    `CREATE TABLE IF NOT EXISTS student_declarations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      school_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      date_of_birth TEXT,
      student_signer_name TEXT,
      guardian_name TEXT,
      guardian_signature_required INTEGER DEFAULT 0,
      signed_at TEXT,
      witness_user_id INTEGER,
      document_version TEXT NOT NULL,
      file_name TEXT,
      file_hash TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, school_id)
    )`,
    callback
  );
};

// South African ID number checksum validation (Luhn algorithm).
const isValidSAIdNumber = (idNumber) => {
  if (!/^\d{13}$/.test(String(idNumber || ""))) {
    return false;
  }

  let total = 0;

  for (let i = 0; i < 13; i++) {
    let digit = Number(idNumber[i]);

    // Double every second digit from the right.
    if ((12 - i) % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    total += digit;
  }

  return total % 10 === 0;
};

// Derive DOB from the first six digits of the ID number.
const getDateOfBirthFromSAId = (idNumber) => {
  if (!isValidSAIdNumber(idNumber)) {
    return null;
  }

  const yy = Number(idNumber.substring(0, 2));
  const month = Number(idNumber.substring(2, 4));
  const day = Number(idNumber.substring(4, 6));

  const currentYY = new Date().getFullYear() % 100;
  const year = yy > currentYY ? 1900 + yy : 2000 + yy;

  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  const today = new Date();
  const todayUTC = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  if (date.getTime() > todayUTC) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;

  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const today = new Date();

  let age = today.getFullYear() - year;

  if (
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  ) {
    age--;
  }

  return age >= 0 && age <= 120 ? age : null;
};

const getStudent = (studentId, schoolId, callback) => {
  db.get(
    `SELECT id, fullname, idNumber, school_id, user_id
     FROM students
     WHERE id = ? AND school_id = ?`,
    [studentId, schoolId],
    callback
  );
};

const validSignature = (signature) =>
  typeof signature === "string" &&
  /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(signature) &&
  signature.length <= 2 * 1024 * 1024;

export const getDeclarationStatus = (req, res) => {
  const schoolId = getSchoolId(req);
  const studentId = Number(req.params.studentId);

  if (!schoolId || !Number.isInteger(studentId) || studentId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid school or student."
    });
  }

  ensureTable((tableErr) => {
    if (tableErr) {
      console.error("DECLARATION TABLE ERROR:", tableErr.message);
      return res.status(500).json({
        success: false,
        message: "Could not load declaration."
      });
    }

    getStudent(studentId, schoolId, (studentErr, student) => {
      if (studentErr || !student) {
        return res.status(studentErr ? 500 : 404).json({
          success: false,
          message: "Student not found."
        });
      }

      if (
        getRole(req) === "student" &&
        Number(student.user_id) !== Number(req.user.id)
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied."
        });
      }

      db.get(
        `SELECT id, status, date_of_birth, student_signer_name,
                guardian_name, guardian_signature_required, signed_at,
                document_version, file_name
         FROM student_declarations
         WHERE student_id = ? AND school_id = ?`,
        [studentId, schoolId],
        (err, declaration) => {
          if (err) {
            return res.status(500).json({
              success: false,
              message: "Could not load declaration."
            });
          }

          return res.json({
            success: true,
            student: {
              id: student.id,
              fullname: student.fullname
            },
            declaration: declaration || {
              status: "Pending",
              document_version: documentVersion
            }
          });
        }
      );
    });
  });
};

export const signStudentDeclaration = (req, res) => {
  const schoolId = getSchoolId(req);
  const studentId = Number(req.params.studentId);

  if (!schoolId || !Number.isInteger(studentId) || studentId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid school or student."
    });
  }

  // Only the student linked to this profile may submit a remote signature.
  if (getRole(req) !== "student") {
    return res.status(403).json({
      success: false,
      message: "Only the student can sign this declaration through their own account."
    });
  }

  const {
    studentSignature,
    guardianName,
    guardianSignature,
    pdfBase64
  } = req.body || {};

  if (!validSignature(studentSignature)) {
    return res.status(400).json({
      success: false,
      message: "A valid student signature is required."
    });
  }

  if (!pdfBase64 || typeof pdfBase64 !== "string") {
    return res.status(400).json({
      success: false,
      message: "The signed PDF is required."
    });
  }

  if (guardianName && String(guardianName).trim().length > 150) {
    return res.status(400).json({
      success: false,
      message: "The guardian name is too long."
    });
  }

  const pdfData = pdfBase64.replace(
    /^data:application\/pdf;base64,/,
    ""
  );

  if (
    !/^[A-Za-z0-9+/]+={0,2}$/.test(pdfData) ||
    pdfData.length > 12 * 1024 * 1024
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid PDF file."
    });
  }

  const pdfBuffer = Buffer.from(pdfData, "base64");

  if (pdfBuffer.subarray(0, 5).toString() !== "%PDF-") {
    return res.status(400).json({
      success: false,
      message: "The uploaded document is not a valid PDF."
    });
  }

  ensureTable((tableErr) => {
    if (tableErr) {
      return res.status(500).json({
        success: false,
        message: "Could not prepare declaration storage."
      });
    }

    getStudent(studentId, schoolId, (studentErr, student) => {
      if (studentErr || !student) {
        return res.status(studentErr ? 500 : 404).json({
          success: false,
          message: "Student not found for this school."
        });
      }

      if (Number(student.user_id) !== Number(req.user.id)) {
        return res.status(403).json({
          success: false,
          message: "You can only sign your own declaration."
        });
      }

      const dateOfBirth = getDateOfBirthFromSAId(student.idNumber);

      if (!dateOfBirth) {
        return res.status(400).json({
          success: false,
          message: "The ID number saved in your student profile is invalid. Please contact your driving school."
        });
      }

      const age = calculateAge(dateOfBirth);

      if (age === null) {
        return res.status(400).json({
          success: false,
          message: "Could not verify your age from your ID number."
        });
      }

      const guardianRequired = age < 18;

      if (
        guardianRequired &&
        (!String(guardianName || "").trim() ||
          !validSignature(guardianSignature))
      ) {
        return res.status(400).json({
          success: false,
          message: "A parent or legal guardian name and signature are required because you are under 18."
        });
      }

      fs.mkdir(storageRoot, { recursive: true }, (mkdirErr) => {
        if (mkdirErr) {
          console.error("DECLARATION STORAGE ERROR:", mkdirErr.message);
          return res.status(500).json({
            success: false,
            message: "Private document storage is unavailable."
          });
        }

        const fileName =
          `school-${schoolId}-student-${studentId}-${Date.now()}.pdf`;

        const filePath = path.join(storageRoot, fileName);
        const fileHash = crypto
          .createHash("sha256")
          .update(pdfBuffer)
          .digest("hex");

        const signedAt = new Date().toISOString();

        fs.writeFile(filePath, pdfBuffer, { flag: "wx" }, (writeErr) => {
          if (writeErr) {
            console.error("DECLARATION WRITE ERROR:", writeErr.message);
            return res.status(500).json({
              success: false,
              message: "Could not save signed declaration."
            });
          }

          db.run(
            `INSERT INTO student_declarations
              (student_id, school_id, status, date_of_birth,
               student_signer_name, guardian_name,
               guardian_signature_required, signed_at,
               witness_user_id, document_version, file_name, file_hash)
             VALUES (?, ?, 'Signed', ?, ?, ?, ?, ?, NULL, ?, ?, ?)
             ON CONFLICT(student_id, school_id) DO UPDATE SET
               status = 'Signed',
               date_of_birth = excluded.date_of_birth,
               student_signer_name = excluded.student_signer_name,
               guardian_name = excluded.guardian_name,
               guardian_signature_required = excluded.guardian_signature_required,
               signed_at = excluded.signed_at,
               witness_user_id = NULL,
               document_version = excluded.document_version,
               file_name = excluded.file_name,
               file_hash = excluded.file_hash`,
            [
              studentId,
              schoolId,
              dateOfBirth,
              student.fullname,
              guardianRequired ? String(guardianName).trim() : null,
              guardianRequired ? 1 : 0,
              signedAt,
              documentVersion,
              fileName,
              fileHash
            ],
            function (saveErr) {
              if (saveErr) {
                fs.unlink(filePath, () => {});
                console.error("DECLARATION RECORD ERROR:", saveErr.message);
                return res.status(500).json({
                  success: false,
                  message: "Could not record signed declaration."
                });
              }

              return res.json({
                success: true,
                message: "Student declaration signed and securely stored.",
                status: "Signed",
                signedAt,
                documentVersion,
                guardianSignatureRequired: guardianRequired
              });
            }
          );
        });
      });
    });
  });
};

export const downloadStudentDeclaration = (req, res) => {
  const schoolId = getSchoolId(req);
  const studentId = Number(req.params.studentId);

  if (!schoolId || !Number.isInteger(studentId) || studentId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid school or student."
    });
  }

  ensureTable((tableErr) => {
    if (tableErr) {
      return res.status(500).json({
        success: false,
        message: "Could not access declaration."
      });
    }

    getStudent(studentId, schoolId, (studentErr, student) => {
      if (studentErr || !student) {
        return res.status(studentErr ? 500 : 404).json({
          success: false,
          message: "Student not found."
        });
      }

      if (
        getRole(req) === "student" &&
        Number(student.user_id) !== Number(req.user.id)
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied."
        });
      }

      if (!canManage(req) && getRole(req) !== "student") {
        return res.status(403).json({
          success: false,
          message: "Access denied."
        });
      }

      db.get(
        `SELECT file_name
         FROM student_declarations
         WHERE student_id = ? AND school_id = ? AND status = 'Signed'`,
        [studentId, schoolId],
        (err, declaration) => {
          if (err || !declaration?.file_name) {
            return res.status(404).json({
              success: false,
              message: "No signed declaration was found."
            });
          }

          const safeName = path.basename(declaration.file_name);
          const filePath = path.join(storageRoot, safeName);

          if (!fs.existsSync(filePath)) {
            return res.status(404).json({
              success: false,
              message: "The signed PDF is missing from storage."
            });
          }

          res.setHeader("Content-Type", "application/pdf");
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="${safeName}"`
          );

          return res.sendFile(filePath);
        }
      );
    });
  });
};