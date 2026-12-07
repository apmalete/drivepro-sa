
import express from "express";
import crypto from "crypto";
import db from "../database/database.js";

const router = express.Router();

const VERIFY_TOKEN = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
const APP_SECRET = process.env.META_APP_SECRET;

function runDatabase(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (error) {
      if (error) return reject(error);
      resolve({
        changes: this.changes,
        lastID: this.lastID
      });
    });
  });
}

function queryDatabase(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) return reject(error);
      resolve(row || null);
    });
  });
}

async function ensureWebhookTables() {
  await runDatabase(`
    CREATE TABLE IF NOT EXISTS whatsapp_message_status (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id TEXT,
      recipient_id TEXT,
      status TEXT,
      event_timestamp TEXT,
      error_code TEXT,
      error_message TEXT,
      payload TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await runDatabase(`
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

  await runDatabase(`
    CREATE INDEX IF NOT EXISTS
    idx_whatsapp_notification_message_id
    ON whatsapp_notification_log(message_id)
  `);
}

async function saveStatuses(statuses) {
  const rank = {
    sent: 1,
    delivered: 2,
    read: 3
  };

  for (const item of statuses) {
    const error = item.errors?.[0];

    const eventTime = item.timestamp
      ? new Date(Number(item.timestamp) * 1000).toISOString()
      : null;

    // Save every status report received from Meta.
    await runDatabase(`
      INSERT INTO whatsapp_message_status (
        message_id,
        recipient_id,
        status,
        event_timestamp,
        error_code,
        error_message,
        payload
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      item.id || null,
      item.recipient_id || null,
      item.status || null,
      eventTime,
      error?.code != null ? String(error.code) : null,
      error?.title || error?.message || null,
      JSON.stringify(item)
    ]);

    // Log the actual Meta delivery report, even if untracked.
    console.log("WHATSAPP META DELIVERY REPORT:", {
      messageId: item.id,
      recipient: item.recipient_id,
      status: item.status,
      errors: item.errors || []
    });

    if (!item.id || !item.status) continue;

    const status = String(item.status).toLowerCase();

    if (!["sent", "delivered", "read", "failed"].includes(status)) {
      continue;
    }

    const log = await queryDatabase(
      `SELECT id, status
       FROM whatsapp_notification_log
       WHERE message_id = ?
       LIMIT 1`,
      [item.id]
    );

    if (!log) {
      console.warn(
        "WhatsApp status received for an untracked message ID:",
        item.id
      );
      continue;
    }

    const current = String(log.status || "").toLowerCase();

    const shouldAdvance =
      status === "failed"
        ? !["delivered", "read"].includes(current)
        : (rank[status] || 0) > (rank[current] || 0);

    if (!shouldAdvance) continue;

    const timestampColumn =
      status === "delivered"
        ? "delivered_at"
        : status === "read"
          ? "read_at"
          : null;

    if (timestampColumn) {
      await runDatabase(`
        UPDATE whatsapp_notification_log
        SET status = ?,
            ${timestampColumn} = COALESCE(${timestampColumn}, ?),
            updated_at = CURRENT_TIMESTAMP,
            last_error = NULL
        WHERE message_id = ?
      `, [
        status,
        eventTime || new Date().toISOString(),
        item.id
      ]);
    } else {
      await runDatabase(`
        UPDATE whatsapp_notification_log
        SET status = ?,
            updated_at = CURRENT_TIMESTAMP,
            last_error = CASE
              WHEN ? = 'failed' THEN ?
              ELSE last_error
            END
        WHERE message_id = ?
      `, [
        status,
        status,
        error?.title || error?.message || null,
        item.id
      ]);
    }

    console.log(
      `WhatsApp delivery status updated: ${status}; message ID: ${item.id}`
    );
  }
}

// Meta webhook verification.
router.get("/", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (
    mode === "subscribe" &&
    VERIFY_TOKEN &&
    token === VERIFY_TOKEN
  ) {
    console.log("WhatsApp webhook verified.");
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

// Receive Meta delivery reports.
router.post(
  "/",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      if (!APP_SECRET) {
        console.error("META_APP_SECRET is not configured.");
        return res.sendStatus(500);
      }

      const signature = req.get("x-hub-signature-256");

      if (!signature || !Buffer.isBuffer(req.body)) {
        console.warn("WhatsApp webhook signature or raw body missing.");
        return res.sendStatus(401);
      }

      const expectedSignature =
        "sha256=" +
        crypto
          .createHmac("sha256", APP_SECRET)
          .update(req.body)
          .digest("hex");

      const supplied = Buffer.from(signature);
      const expected = Buffer.from(expectedSignature);

      if (
        supplied.length !== expected.length ||
        !crypto.timingSafeEqual(supplied, expected)
      ) {
        console.warn("Invalid WhatsApp webhook signature.");
        return res.sendStatus(401);
      }

      const body = JSON.parse(req.body.toString("utf8"));

      await ensureWebhookTables();

      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          const value = change.value || {};

          await saveStatuses(value.statuses || []);
        }
      }

      return res.sendStatus(200);

    } catch (error) {
      console.error(
        "WhatsApp webhook processing failed:",
        error.message
      );

      return res.sendStatus(500);
    }
  }
);

export default router;
