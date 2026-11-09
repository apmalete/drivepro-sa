/**
 * DrivePro-SA WhatsApp scheduler.
 * Same-day reminders are eligible from 07:00 Africa/Johannesburg onward.
 * A durable notification log prevents normal polling/restarts from resending
 * notifications already claimed or accepted by Meta.
 */

import crypto from "crypto";
import db from "../database/database.js";
import {
  isWhatsAppConfigured,
  sendTestBookingConfirmation,
  sendTestDayReminder,
  sendLessonBookingNotification,
  sendLessonDayReminder,
} from "./whatsappService.js";

const TIME_ZONE = "Africa/Johannesburg";
const CHECK_INTERVAL = 60 * 1000;
const SAME_DAY_START_HOUR = 7;
const SAME_DAY_END_HOUR = 20;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MINUTES = 5;

let schedulerRunning = false;
let schedulerInterval = null;
let schemaReady = false;
const missingPhoneWarnings = new Set();

function queryAll(sql, params = []) {
  return new Promise((resolve, reject) => db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows || [])));
}

function execute(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

function southAfricanParts() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  return Object.fromEntries(parts.filter((p) => p.type !== "literal").map((p) => [p.type, p.value]));
}

function getSouthAfricanDate() {
  const p = southAfricanParts();
  return `${p.year}-${p.month}-${p.day}`;
}

function isSameDayReminderTime() {
  const p = southAfricanParts();
  const hour = Number(p.hour);
  return hour >= SAME_DAY_START_HOUR && hour < SAME_DAY_END_HOUR;
}

async function ensureNotificationLog() {
  if (schemaReady) return;
  await execute(`
    CREATE TABLE IF NOT EXISTS whatsapp_notification_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      idempotency_key TEXT NOT NULL UNIQUE,
      school_id INTEGER NOT NULL,
      booking_type TEXT NOT NULL,
      booking_id INTEGER NOT NULL,
      notification_type TEXT NOT NULL,
      recipient TEXT,
      message_id TEXT,
      status TEXT NOT NULL DEFAULT 'sending',
      attempts INTEGER NOT NULL DEFAULT 1,
      last_error TEXT,
      retry_after TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      sent_at TEXT,
      delivered_at TEXT,
      read_at TEXT
    )
  `);
  await execute("CREATE INDEX IF NOT EXISTS idx_whatsapp_notification_message_id ON whatsapp_notification_log(message_id)");
  await execute("CREATE INDEX IF NOT EXISTS idx_whatsapp_notification_school_booking ON whatsapp_notification_log(school_id, booking_type, booking_id)");
  schemaReady = true;
}

function makeIdempotencyKey(type, booking, recipient) {
  // Include the current booking content so a materially edited booking can
  // receive a fresh notification even though its database ID is unchanged.
  const content = type.startsWith("lesson")
    ? [booking.student, booking.instructor, booking.vehicle, booking.lesson_date, booking.lesson_time, recipient]
    : [booking.student_name, booking.test_type, booking.booking_date, booking.booking_time, booking.test_centre, recipient];
  const digest = crypto.createHash("sha256").update(JSON.stringify(content)).digest("hex");
  return `${booking.school_id}:${type}:${booking.id}:${digest}`;
}

async function claimNotification({ key, bookingType, booking, notificationType, recipient }) {
  const inserted = await execute(`
    INSERT OR IGNORE INTO whatsapp_notification_log
      (idempotency_key, school_id, booking_type, booking_id, notification_type, recipient, status, attempts, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'sending', 1, CURRENT_TIMESTAMP)
  `, [key, booking.school_id, bookingType, booking.id, notificationType, recipient]);

  if (inserted.changes === 1) return true;

  // Retry only explicit, recorded failures. Never auto-retry "unknown" or
  // abandoned "sending" records because Meta may already have accepted them.
  const retried = await execute(`
    UPDATE whatsapp_notification_log
       SET status = 'sending', attempts = attempts + 1,
           last_error = NULL, retry_after = NULL, updated_at = CURRENT_TIMESTAMP
     WHERE idempotency_key = ?
       AND status = 'failed'
       AND attempts < ?
       AND (retry_after IS NULL OR datetime(retry_after) <= CURRENT_TIMESTAMP)
  `, [key, MAX_ATTEMPTS]);
  return retried.changes === 1;
}

async function updateNotification(key, status, details = {}) {
  await execute(`
    UPDATE whatsapp_notification_log
       SET status = ?, message_id = COALESCE(?, message_id),
           last_error = ?, retry_after = ?,
           sent_at = CASE WHEN ? = 'sent' THEN CURRENT_TIMESTAMP ELSE sent_at END,
           updated_at = CURRENT_TIMESTAMP
     WHERE idempotency_key = ?
  `, [status, details.messageId || null, details.error || null, details.retryAfter || null, status, key]);
}

async function markLegacyFlag(bookingType, booking) {
  if (booking.school_id == null) throw new Error(`Booking ${booking.id} has no school_id.`);
  if (bookingType === "test") {
    const flag = booking.notificationType === "same_day" ? "day_reminder_sent" : "reminder_sent";
    await execute(`UPDATE test_bookings SET ${flag} = 1 WHERE id = ? AND school_id = ?`, [booking.id, booking.school_id]);
  } else {
    const flag = booking.notificationType === "same_day" ? "day_reminder_sent" : "notification_sent";
    await execute(`UPDATE lessons SET ${flag} = 1 WHERE id = ? AND school_id = ?`, [booking.id, booking.school_id]);
  }
}


async function reconcileEarlyWebhookStatus(messageId) {
  const latest = await new Promise((resolve, reject) => {
    db.get(
      `SELECT status, event_timestamp, error_message
         FROM whatsapp_message_status
        WHERE message_id = ?
        ORDER BY id DESC
        LIMIT 1`,
      [messageId],
      (error, row) => error ? reject(error) : resolve(row || null)
    );
  });
  if (!latest || !["sent", "delivered", "read", "failed"].includes(String(latest.status).toLowerCase())) return;
  const status = String(latest.status).toLowerCase();
  const timestampColumn = status === "delivered" ? "delivered_at" : status === "read" ? "read_at" : null;
  if (timestampColumn) {
    await execute(`UPDATE whatsapp_notification_log
                      SET status = ?, ${timestampColumn} = COALESCE(${timestampColumn}, ?),
                          last_error = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE message_id = ?`,
      [status, latest.event_timestamp || new Date().toISOString(), status === "failed" ? latest.error_message : null, messageId]);
  } else {
    await execute(`UPDATE whatsapp_notification_log
                      SET status = ?, last_error = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE message_id = ?`,
      [status, status === "failed" ? latest.error_message : null, messageId]);
  }
}

async function sendTracked({ bookingType, booking, notificationType, sender }) {
  if (!booking.phone) {
    const warningKey = `${bookingType}:${booking.id}:${booking.school_id}`;
    if (!missingPhoneWarnings.has(warningKey)) {
      console.warn(`WhatsApp ${notificationType} skipped: no phone number.`);
      missingPhoneWarnings.add(warningKey);
    }
    return;
  }

  const key = makeIdempotencyKey(`${bookingType}_${notificationType}`, booking, booking.phone);
  const claimed = await claimNotification({
    key,
    bookingType,
    booking,
    notificationType,
    recipient: booking.phone,
  });

  if (!claimed) return;

  let response;

  // Only errors from the actual Meta send are classified as send failures.
  try {
    response = await sender(booking);
  } catch (error) {
    try {
      if (error.whatsappAmbiguous) {
        await updateNotification(key, "unknown", {
          error: error.message || "Unknown Meta send outcome; manual review required."
        });
      } else if (error.whatsappRetryable) {
        const retryAfter = new Date(Date.now() + RETRY_DELAY_MINUTES * 60000).toISOString();
        await updateNotification(key, "failed", { error: error.message, retryAfter });
      } else {
        await updateNotification(key, "failed", { error: error.message, retryAfter: null });
      }
    } catch (logError) {
      console.error("Could not record WhatsApp send failure:", logError.message);
    }

    console.error(`WhatsApp ${notificationType} send failed:`, error.message);
    return;
  }

  const messageId = response?.messages?.[0]?.id || null;

  if (!messageId) {
    await updateNotification(key, "unknown", {
      error: "Meta returned success without a message ID; manual review required."
    });
    return;
  }

  // Meta accepted the message. Never classify later housekeeping errors as send failures.
  try {
    await updateNotification(key, "sent", { messageId });
  } catch (error) {
    console.error("Meta accepted WhatsApp message, but logging its message ID failed. Manual review required:", error.message);
    return;
  }

  try {
    await reconcileEarlyWebhookStatus(messageId);
  } catch (error) {
    console.error("WhatsApp webhook reconciliation failed:", error.message);
  }

  booking.notificationType = notificationType;

  try {
    await markLegacyFlag(bookingType, booking);
  } catch (error) {
    console.error("WhatsApp was accepted by Meta, but the booking flag update failed:", error.message);
  }

  console.log(`WhatsApp ${notificationType} accepted by Meta. Message ID: ${messageId}.`);
}

async function getTestBookings(today, sameDay = false) {
  return queryAll(`
    SELECT tb.id, tb.student_id, tb.student_name, tb.test_type, tb.booking_date,
           tb.booking_time, tb.test_centre, tb.booking_reference, tb.status,
           tb.school_id, s.phone
      FROM test_bookings tb
      LEFT JOIN students s ON s.id = tb.student_id AND s.school_id = tb.school_id
     WHERE tb.status = 'Confirmed'
       AND ${sameDay ? "tb.booking_date = ? AND tb.day_reminder_sent = 0" : "tb.booking_date >= ? AND tb.reminder_sent = 0"}
     ORDER BY tb.booking_date, tb.booking_time
  `, [today]);
}

async function getLessons(today, sameDay = false) {
  return queryAll(`
    SELECT l.id, l.student, l.instructor, l.vehicle, l.lesson_date,
           l.lesson_time, l.status, l.school_id, s.phone
      FROM lessons l
      LEFT JOIN students s
        ON LOWER(TRIM(s.fullname)) = LOWER(TRIM(l.student))
       AND s.school_id = l.school_id
     WHERE LOWER(COALESCE(l.status, '')) NOT IN ('cancelled', 'completed')
       AND ${sameDay ? "l.lesson_date = ? AND l.day_reminder_sent = 0" : "l.lesson_date >= ? AND l.notification_sent = 0"}
     ORDER BY l.lesson_date, l.lesson_time
  `, [today]);
}

async function processTestConfirmations(today) {
  const rows = await getTestBookings(today, false);
  for (const booking of rows) {
    await sendTracked({ bookingType: "test", booking, notificationType: "confirmation", sender: sendTestBookingConfirmation });
  }
}

async function processTestDayReminders(today) {
  if (!isSameDayReminderTime()) return;
  const rows = await getTestBookings(today, true);
  for (const booking of rows) {
    await sendTracked({ bookingType: "test", booking, notificationType: "same_day", sender: sendTestDayReminder });
  }
}

async function processLessonConfirmations(today) {
  const rows = await getLessons(today, false);
  for (const lesson of rows) {
    await sendTracked({ bookingType: "lesson", booking: lesson, notificationType: "confirmation", sender: sendLessonBookingNotification });
  }
}

async function processLessonDayReminders(today) {
  if (!isSameDayReminderTime()) return;
  const rows = await getLessons(today, true);
  for (const lesson of rows) {
    await sendTracked({ bookingType: "lesson", booking: lesson, notificationType: "same_day", sender: sendLessonDayReminder });
  }
}

async function runWhatsAppReminderCheck() {
  if (schedulerRunning) return;
  schedulerRunning = true;
  try {
    if (!isWhatsAppConfigured()) return;
    await ensureNotificationLog();
    const today = getSouthAfricanDate();
    await processTestConfirmations(today);
    await processTestDayReminders(today);
    await processLessonConfirmations(today);
    await processLessonDayReminders(today);
  } catch (error) {
    console.error("WHATSAPP SCHEDULER CHECK ERROR:", error.message);
  } finally {
    schedulerRunning = false;
  }
}

export function startWhatsAppReminderScheduler() {
  const enabled = String(process.env.WHATSAPP_SCHEDULER_ENABLED || "false").toLowerCase() === "true";
  if (!enabled) {
    console.log("WhatsApp reminder scheduler is disabled.");
    return;
  }
  if (schedulerInterval) {
    console.log("WhatsApp reminder scheduler is already running.");
    return;
  }
  console.log(`WhatsApp reminder scheduler started. Same-day reminders are eligible from 07:00 to 19:59 ${TIME_ZONE}.`);
  runWhatsAppReminderCheck();
  schedulerInterval = setInterval(runWhatsAppReminderCheck, CHECK_INTERVAL);
}

