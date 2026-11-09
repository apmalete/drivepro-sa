
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getEncryptionKey() {
  const keyHex = process.env.WHATSAPP_TOKEN_ENCRYPTION_KEY;

  if (!keyHex || !/^[a-f0-9]{64}$/i.test(keyHex)) {
    throw new Error(
      "WhatsApp token encryption key is missing or invalid."
    );
  }

  return Buffer.from(keyHex, "hex");
}

export function encryptWhatsAppToken(accessToken) {
  if (
    typeof accessToken !== "string" ||
    accessToken.trim() === ""
  ) {
    throw new Error("A valid WhatsApp access token is required.");
  }

  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(accessToken, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return {
    encrypted_access_token: encrypted.toString("base64"),
    token_iv: iv.toString("base64"),
    token_auth_tag: authTag.toString("base64"),
  };
}

export function decryptWhatsAppToken(connection) {
  if (
    !connection?.encrypted_access_token ||
    !connection?.token_iv ||
    !connection?.token_auth_tag
  ) {
    throw new Error(
      "Encrypted WhatsApp token information is incomplete."
    );
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(connection.token_iv, "base64");
  const authTag = Buffer.from(
    connection.token_auth_tag,
    "base64"
  );
  const encrypted = Buffer.from(
    connection.encrypted_access_token,
    "base64"
  );

  if (
    iv.length !== IV_LENGTH ||
    authTag.length !== AUTH_TAG_LENGTH ||
    encrypted.length === 0
  ) {
    throw new Error(
      "Encrypted WhatsApp token data is invalid."
    );
  }

  try {
    const decipher = createDecipheriv(ALGORITHM, key, iv);

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch {
    throw new Error(
      "WhatsApp token decryption failed. Check the encryption key and stored data."
    );
  }
}
