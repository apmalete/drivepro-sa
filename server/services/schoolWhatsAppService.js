import db from "../database/database.js";
import {
  encryptWhatsAppToken,
  decryptWhatsAppToken,
} from "./whatsappEncryptionService.js";

// Save or update a school's WhatsApp connection.
// The access token is encrypted before it reaches the database.
export function saveSchoolWhatsAppConnection({
  schoolId,
  businessAccountId,
  wabaId,
  phoneNumberId,
  displayPhoneNumber,
  verifiedName,
  accessToken,
  connectedBy,
}) {
  return new Promise((resolve, reject) => {
    if (!Number.isInteger(Number(schoolId)) || Number(schoolId) <= 0) {
      return reject(new Error("A valid school ID is required."));
    }

    if (!phoneNumberId || !accessToken) {
      return reject(
        new Error("WhatsApp phone number ID and access token are required.")
      );
    }

    const encryptedToken = encryptWhatsAppToken(accessToken);

    db.run(
      `
      INSERT INTO school_whatsapp_connections (
        school_id,
        business_account_id,
        waba_id,
        phone_number_id,
        display_phone_number,
        verified_name,
        encrypted_access_token,
        token_iv,
        token_auth_tag,
        connection_status,
        connected_by,
        connected_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'connected', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(school_id) DO UPDATE SET
        business_account_id = excluded.business_account_id,
        waba_id = excluded.waba_id,
        phone_number_id = excluded.phone_number_id,
        display_phone_number = excluded.display_phone_number,
        verified_name = excluded.verified_name,
        encrypted_access_token = excluded.encrypted_access_token,
        token_iv = excluded.token_iv,
        token_auth_tag = excluded.token_auth_tag,
        connection_status = 'connected',
        connected_by = excluded.connected_by,
        connected_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      `,
      [
        Number(schoolId),
        businessAccountId || null,
        wabaId || null,
        String(phoneNumberId),
        displayPhoneNumber || null,
        verifiedName || null,
        encryptedToken.encrypted_access_token,
        encryptedToken.token_iv,
        encryptedToken.token_auth_tag,
        connectedBy || null,
      ],
      function (error) {
        if (error) return reject(error);

        resolve({
          schoolId: Number(schoolId),
          connectionStatus: "connected",
        });
      }
    );
  });
}

// Retrieve a school's connection internally.
// Never return this object directly to the frontend.
export function getSchoolWhatsAppCredentials(schoolId) {
  return new Promise((resolve, reject) => {
    db.get(
      `
      SELECT *
      FROM school_whatsapp_connections
      WHERE school_id = ?
        AND connection_status = 'connected'
      `,
      [Number(schoolId)],
      (error, connection) => {
        if (error) return reject(error);

        if (!connection) {
          return resolve(null);
        }

        try {
          const accessToken = decryptWhatsAppToken(connection);

          resolve({
            schoolId: connection.school_id,
            phoneNumberId: connection.phone_number_id,
            accessToken,
            displayPhoneNumber: connection.display_phone_number,
            verifiedName: connection.verified_name,
            wabaId: connection.waba_id,
          });
        } catch (decryptError) {
          reject(decryptError);
        }
      }
    );
  });
}

// Safe connection status for the frontend.
// Never expose encrypted token fields or access tokens.
export function getSchoolWhatsAppStatus(schoolId) {
  return new Promise((resolve, reject) => {
    db.get(
      `
      SELECT
        school_id,
        display_phone_number,
        verified_name,
        connection_status,
        connected_at,
        updated_at
      FROM school_whatsapp_connections
      WHERE school_id = ?
      `,
      [Number(schoolId)],
      (error, connection) => {
        if (error) return reject(error);

        if (!connection) {
          return resolve({
            schoolId: Number(schoolId),
            connected: false,
            connectionStatus: "disconnected",
          });
        }

        resolve({
          schoolId: connection.school_id,
          connected: connection.connection_status === "connected",
          connectionStatus: connection.connection_status,
          displayPhoneNumber: connection.display_phone_number,
          verifiedName: connection.verified_name,
          connectedAt: connection.connected_at,
          updatedAt: connection.updated_at,
        });
      }
    );
  });
}

// Disconnect a school's WhatsApp number.
export function disconnectSchoolWhatsApp(schoolId) {
  return new Promise((resolve, reject) => {
    db.run(
      `
      UPDATE school_whatsapp_connections
      SET
        connection_status = 'disconnected',
        encrypted_access_token = NULL,
        token_iv = NULL,
        token_auth_tag = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE school_id = ?
      `,
      [Number(schoolId)],
      function (error) {
        if (error) return reject(error);

        resolve({
          schoolId: Number(schoolId),
          disconnected: this.changes > 0,
        });
      }
    );
  });
}