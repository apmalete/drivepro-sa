/**
 * DrivePro-SA central WhatsApp Cloud API service.
 * Keeps the existing environment variable names and template parameter order.
 */

const API_VERSION = process.env.WHATSAPP_API_VERSION || "v25.0";
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

const TEST_BOOKING_TEMPLATE = process.env.WHATSAPP_TEST_BOOKING_TEMPLATE || "drivepro_test_booking";
const TEST_BOOKING_TEMPLATE_LANGUAGE = process.env.WHATSAPP_TEST_BOOKING_LANGUAGE || "en";
const TEST_DAY_TEMPLATE = process.env.WHATSAPP_TEST_DAY_REMINDER_TEMPLATE || "";
const TEST_DAY_TEMPLATE_LANGUAGE = process.env.WHATSAPP_TEST_DAY_REMINDER_LANGUAGE || "en";
const LESSON_BOOKING_TEMPLATE = process.env.WHATSAPP_LESSON_BOOKING_TEMPLATE || "";
const LESSON_BOOKING_TEMPLATE_LANGUAGE = process.env.WHATSAPP_LESSON_BOOKING_LANGUAGE || "en";
const LESSON_DAY_TEMPLATE = process.env.WHATSAPP_LESSON_DAY_REMINDER_TEMPLATE || "";
const LESSON_DAY_TEMPLATE_LANGUAGE = process.env.WHATSAPP_LESSON_DAY_REMINDER_LANGUAGE || "en";

export function normalizeWhatsAppPhoneNumber(phoneNumber) {
  if (!phoneNumber) throw new Error("A WhatsApp phone number is required.");
  let phone = String(phoneNumber).trim().replace(/[\s()-]/g, "");
  if (phone.startsWith("+")) phone = phone.slice(1);
  if (phone.startsWith("0")) phone = "27" + phone.slice(1);
  if (!/^27[0-9]{9}$/.test(phone)) {
    throw new Error("Invalid South African WhatsApp number. Use 0XXXXXXXXX or 27XXXXXXXXX.");
  }
  return phone;
}

export function isWhatsAppConfigured() {
  return Boolean(ACCESS_TOKEN && PHONE_NUMBER_ID);
}

function getWhatsAppApiUrl() {
  if (!PHONE_NUMBER_ID) throw new Error("WHATSAPP_PHONE_NUMBER_ID is not configured.");
  return `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;
}

async function parseWhatsAppResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.message || `WhatsApp API request failed (HTTP ${response.status}).`);
    error.httpStatus = response.status;
    error.whatsappDefinitiveFailure = response.status >= 400 && response.status < 500 && response.status !== 429;
    error.whatsappRetryable = response.status === 429;
    throw error;
  }
  return data;
}

async function postMessage(requestBody) {
  if (!ACCESS_TOKEN) throw new Error("WHATSAPP_ACCESS_TOKEN is not configured.");
  let response;
  try {
    response = await fetch(getWhatsAppApiUrl(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    // A network failure/timeout is ambiguous: Meta may have accepted the message.
    // The scheduler records it as "unknown" and does not automatically resend.
    error.whatsappAmbiguous = true;
    throw error;
  }
  return parseWhatsAppResponse(response);
}

export async function sendWhatsAppText(phoneNumber, message) {
  if (!message || !String(message).trim()) throw new Error("A WhatsApp message is required.");
  const to = normalizeWhatsAppPhoneNumber(phoneNumber);
  return postMessage({
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { preview_url: false, body: String(message) },
  });
}

export async function sendWhatsAppTemplate(phoneNumber, templateName, languageCode = "en", parameters = []) {
  if (!templateName) throw new Error("A WhatsApp template name is required.");
  if (!Array.isArray(parameters)) throw new Error("Template parameters must be an array.");
  const to = normalizeWhatsAppPhoneNumber(phoneNumber);
  return postMessage({
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      components: [{
        type: "body",
        parameters: parameters.map((value) => ({ type: "text", text: String(value ?? "") })),
      }],
    },
  });
}

export async function sendDriveProTestMessage(phoneNumber) {
  return sendWhatsAppText(
    phoneNumber,
    "DrivePro-SA WhatsApp Test\n\nHello! This is a test message from DrivePro-SA.\n\nWhatsApp notifications are connected successfully."
  );
}

function formatDate(dateString) {
  if (!dateString) return "";
  const match = String(dateString).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(dateString);
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (Number.isNaN(date.getTime())) return String(dateString);
  return date.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
}

export async function sendTestBookingConfirmation(booking) {
  if (!booking) throw new Error("Test booking information is required.");
  if (!booking.phone) throw new Error(`No phone number found for ${booking.student_name || "student"}.`);
  return sendWhatsAppTemplate(booking.phone, TEST_BOOKING_TEMPLATE, TEST_BOOKING_TEMPLATE_LANGUAGE, [
    booking.student_name,
    booking.test_type,
    formatDate(booking.booking_date),
    booking.booking_time,
    booking.test_centre || "Test Centre",
  ]);
}

export async function sendTestDayReminder(booking) {
  if (!TEST_DAY_TEMPLATE) throw new Error("WHATSAPP_TEST_DAY_REMINDER_TEMPLATE is not configured yet.");
  if (!booking?.phone) throw new Error(`No phone number found for ${booking?.student_name || "student"}.`);
  return sendWhatsAppTemplate(booking.phone, TEST_DAY_TEMPLATE, TEST_DAY_TEMPLATE_LANGUAGE, [
    booking.student_name,
    booking.test_type,
    booking.booking_time,
    booking.test_centre || "Test Centre",
  ]);
}

export async function sendLessonBookingNotification(lesson) {
  if (!LESSON_BOOKING_TEMPLATE) throw new Error("WHATSAPP_LESSON_BOOKING_TEMPLATE is not configured yet.");
  if (!lesson?.phone) throw new Error(`No phone number found for ${lesson?.student || "student"}.`);
  // Approved template order: student, instructor, vehicle, lesson date, lesson time.
  return sendWhatsAppTemplate(lesson.phone, LESSON_BOOKING_TEMPLATE, LESSON_BOOKING_TEMPLATE_LANGUAGE, [
    lesson.student,
    lesson.instructor,
    lesson.vehicle,
    formatDate(lesson.lesson_date),
    lesson.lesson_time,
  ]);
}

export async function sendLessonDayReminder(lesson) {
  if (!LESSON_DAY_TEMPLATE) throw new Error("WHATSAPP_LESSON_DAY_REMINDER_TEMPLATE is not configured yet.");
  if (!lesson?.phone) throw new Error(`No phone number found for ${lesson?.student || "student"}.`);
  // Confirm this order in Meta Manager before enabling the scheduler.
  return sendWhatsAppTemplate(lesson.phone, LESSON_DAY_TEMPLATE, LESSON_DAY_TEMPLATE_LANGUAGE, [
    lesson.student,
    lesson.lesson_time,
    lesson.instructor,
  ]);
}
