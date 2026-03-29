/**
 * ============================================================
 *  googleSheets.js — Google Sheets Appointment Storage
 *
 *  Saves appointment data to a live Google Sheet
 *  that the receptionist can monitor in real time.
 *
 *  Sheet Columns:
 *  | Name | Phone | Problem | Date | Time | Timestamp |
 *
 *  (Full implementation in Phase 6)
 * ============================================================
 */

"use strict";

const { google } = require("googleapis");
const path = require("path");

// --- Phase 14-16: Clinical Data Resilience (10-minute History Cache) ---
const CACHE_TTL = 5 * 60 * 1000;      // 5 mins for general availability
const HISTORY_TTL = 10 * 60 * 1000;   // 10 mins for critical clinical history

let sheetCache = {
  appointments: null,
  followups: null,
  history: {}, // Object keyed by phone: { data, timestamp }
  lastFetched: 0,
  isQuotaLocked: false,
  lockExpiry: 0
};

/**
 * clearCache
 */
function clearCache() {
  console.log("🧹 Wiping clinical data cache (new data written)...");
  sheetCache = { ...sheetCache, appointments: null, followups: null, history: {}, lastFetched: 0 };
}
// ----------------------------------------------------------------------
/**
 * getAuthClient
 * Creates and returns authenticated Google Sheets API client.
 */
async function getAuthClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: path.join(__dirname, "../credentials.json"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return auth.getClient();
}

/**
 * saveAppointment
 * Appends a new row to the Google Sheet with appointment details.
 *
 * @param {Object} data - { name, phone, problem, date, time }
 * @returns {Object} Google Sheets API response
 */
async function saveAppointment(data) {
  console.log("📊 Saving appointment to Google Sheet...", data);

  try {
    const authClient = await getAuthClient();
    const sheets = google.sheets({ version: "v4", auth: authClient });

    const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
    const range = "Appointments!A:F"; // Columns: Name, Phone, Problem, Date, Time, Timestamp

    const timestamp = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    const values = [
      [
        data.name || "N/A",
        data.phone || "N/A",
        data.problem || "N/A",
        data.date || "N/A",
        data.time || "N/A",
        timestamp,
      ],
    ];

    const response = await sheets.spreadsheets.values.append({
      spreadsheetId, range, valueInputOption: "RAW", requestBody: { values },
    });

    console.log("✅ Appointment saved to sheet successfully!");
    clearCache(); // PHASE 14 FIX: Cache is now stale
    return response.data;
  } catch (error) {
    console.error("❌ Google Sheets error:", error.message);
    throw error;
  }
}

/**
 * getAppointments
 * Retrieves all appointments from the sheet.
 * Useful for checking availability.
 *
 * @returns {Array} List of appointment rows
 */
async function getAppointments() {
  const now = Date.now();
  if (sheetCache.appointments && (now - sheetCache.lastFetched < CACHE_TTL)) {
    console.log("⚡ Fetching appointments from cache...");
    return sheetCache.appointments;
  }

  try {
    const authClient = await getAuthClient();
    const sheets = google.sheets({ version: "v4", auth: authClient });

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID,
      range: "Appointments!A:F",
    });

    const values = response.data.values || [];
    sheetCache.appointments = values; // Cache it!
    sheetCache.lastFetched = now;

    return values;
  } catch (error) {
    if (error.message.includes("quota")) {
      console.warn("⚠️ Google Sheets Quota Exceeded. Activating 2-minute LOCK.");
      sheetCache.isQuotaLocked = true;
      sheetCache.lockExpiry = now + (2 * 60 * 1000);
      return [];
    }
    console.error("❌ Error fetching appointments:", error.message);
    return [];
  }
}

/**
 * saveHealingStatus
 * Appends a record of a post-op follow-up call.
 *
 * @param {Object} data - { phone, name, status, notes }
 */
async function saveHealingStatus(data) {
  console.log("📊 Saving healing status to Google Sheet...", data);

  try {
    const authClient = await getAuthClient();
    const sheets = google.sheets({ version: "v4", auth: authClient });

    const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
    const range = "Followups!A:E"; // Columns: Date, Name, Phone, Healing Status, Notes

    const timestamp = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    const values = [
      [
        timestamp,
        data.name || "N/A",
        data.phone || "N/A",
        data.status || "N/A",
        data.notes || "N/A"
      ],
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId, range, valueInputOption: "RAW", requestBody: { values },
    });

    console.log("✅ Healing status saved successfully!");
    clearCache(); // PHASE 14 FIX: Cache is now stale
  } catch (error) {
    console.error("❌ Error saving healing status:", error.message);
  }
}

/**
 * getPatientHistory
 * Scans both Appointments and Followups for a specific phone number.
 * With absolute 5-second safety timeout for Twilio stability.
 *
 * @param {string} phone - Patient's phone number
 * @returns {Array} List of past interactions
 */
async function getPatientHistory(phone) {
  if (!phone) return { appointments: [], followups: [] };
  const now = Date.now();

  // 1. Quota Shield: If locked, return empty clinical history instantly
  if (sheetCache.isQuotaLocked && now < sheetCache.lockExpiry) {
    console.log("🛡️ QUOTA LOCK ACTIVE: Returning empty history to protect Phone Line.");
    return { appointments: [], followups: [] };
  } else if (sheetCache.isQuotaLocked) {
    sheetCache.isQuotaLocked = false; // Grace period over
  }

  // 2. EHR Bunker: Keyed History Cache (10-minute persistence per patient)
  if (sheetCache.history[phone] && (now - sheetCache.history[phone].timestamp < HISTORY_TTL)) {
    console.log(`⚡ Fetching Clinical History for ${phone} from EHR Bunker...`);
    return sheetCache.history[phone].data;
  }
  
  // 3. Absolute 5-second Safety Timeout for Twilio stability
  const historyPromise = (async () => {
    // To handle history, we need the raw sheet data. Use master cache if fresh.
    let allAppts = sheetCache.appointments;
    let allFollowups = sheetCache.followups;

    if (!allAppts || !allFollowups || (now - sheetCache.lastFetched > CACHE_TTL)) {
      console.log("📊 EHR History cache stale or empty. Fetching from Google...");
      try {
        const authClient = await getAuthClient();
        const sheets = google.sheets({ version: "v4", auth: authClient });
        const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;

        const apptsRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Appointments!A:F" });
        const followupsRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Followups!A:E" });

        allAppts = apptsRes.data.values || [];
        allFollowups = followupsRes.data.values || [];

        sheetCache.appointments = allAppts;
        sheetCache.followups = allFollowups;
        sheetCache.lastFetched = now;
      } catch (err) {
        if (err.message.includes("quota")) {
          console.warn("⚠️ Google Sheets Quota Exceeded (History). Locking for 2 mins.");
          sheetCache.isQuotaLocked = true;
          sheetCache.lockExpiry = now + (2 * 60 * 1000);
          return { appointments: [], followups: [] };
        }
        console.error("❌ Failed history fetch:", err.message);
        return { appointments: [], followups: [] };
      }
    }

    const patientAppts = allAppts.filter(row => row[1] === phone);
    const patientFollowups = allFollowups.filter(row => row[2] === phone);

    const historyData = {
      appointments: patientAppts.map(row => ({ name: row[0], problem: row[2], date: row[3], time: row[4] })),
      followups: patientFollowups.map(row => ({ date: (row[0] || "").split(',')[0], status: row[3], notes: row[4] }))
    };

    // Safe to Bunker!
    sheetCache.history[phone] = { data: historyData, timestamp: now };
    return historyData;
  })();

  // 4. Race against a 5-second timeout
  const timeoutPromise = new Promise((resolve) => 
    setTimeout(() => {
      console.warn("⏳ HISTORY TIMEOUT: Google Sheets took too long. Proceeding without history.");
      resolve({ appointments: [], followups: [] });
    }, 5000)
  );

  return Promise.race([historyPromise, timeoutPromise]);
}

module.exports = {
  saveAppointment,
  getAppointments,
  saveHealingStatus,
  getPatientHistory
};
