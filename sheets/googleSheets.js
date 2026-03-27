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
      spreadsheetId,
      range,
      valueInputOption: "RAW",
      requestBody: { values },
    });

    console.log("✅ Appointment saved to sheet successfully!");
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
  try {
    const authClient = await getAuthClient();
    const sheets = google.sheets({ version: "v4", auth: authClient });

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID,
      range: "Appointments!A:F",
    });

    return response.data.values || [];
  } catch (error) {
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
  } catch (error) {
    console.error("❌ Error saving healing status:", error.message);
  }
}

/**
 * getPatientHistory
 * Scans both Appointments and Followups for a specific phone number.
 *
 * @param {string} phone - Patient's phone number
 * @returns {Array} List of past interactions
 */
async function getPatientHistory(phone) {
  if (!phone) return [];
  console.log(`📊 Searching EHR history for: ${phone}...`);

  try {
    const authClient = await getAuthClient();
    const sheets = google.sheets({ version: "v4", auth: authClient });
    const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;

    // 1. Get all appointments
    const apptsRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Appointments!A:F" });
    const allAppts = apptsRes.data.values || [];
    const patientAppts = allAppts.filter(row => row[1] === phone);

    // 2. Get all followups
    const followupsRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Followups!A:E" });
    const allFollowups = followupsRes.data.values || [];
    const patientFollowups = allFollowups.filter(row => row[2] === phone);

    return {
      appointments: patientAppts.map(row => ({ name: row[0], problem: row[2], date: row[3], time: row[4] })),
      followups: patientFollowups.map(row => ({ date: row[0].split(',')[0], status: row[3], notes: row[4] }))
    };
  } catch (error) {
    console.error("❌ EHR search failed:", error.message);
    return { appointments: [], followups: [] };
  }
}

module.exports = {
  saveAppointment,
  getAppointments,
  saveHealingStatus,
  getPatientHistory
};
