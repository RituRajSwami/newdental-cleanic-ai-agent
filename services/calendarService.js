/**
 * ============================================================
 *  calendarService.js — Google Calendar Management
 *
 *  Responsibility:
 *  - Checks for free/busy slots on the clinic calendar
 *  - Creates 30-minute appointment events
 *  - Removes/Updates events for cancellations
 * ============================================================
 */

"use strict";

const { google } = require("googleapis");
const path = require("path");

const CALENDAR_ID = "riturajswami99@gmail.com";

/**
 * getAuthClient
 * Re-using Service Account authentication for Calendar API.
 */
async function getAuthClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: path.join(__dirname, "../credentials.json"),
    scopes: ["https://www.googleapis.com/auth/calendar"],
  });
  return auth.getClient();
}

/**
 * createEvent
 * Adds a new appointment to the Google Calendar.
 *
 * @param {Object} data - { name, phone, problem, date, time }
 */
async function createEvent(data) {
  console.log("📅 Creating calendar event for:", data.name);
  
  try {
    const authClient = await getAuthClient();
    const calendar = google.calendar({ version: "v3", auth: authClient });

    // --- Phase 11: Working Hours Guard ---
    const hour = parseInt(data.time.split(":")[0]);
    const startHour = parseInt(process.env.WORKING_HOURS_START || "9");
    const endHour = parseInt(process.env.WORKING_HOURS_END || "21");

    if (hour < startHour || hour >= endHour) {
      console.warn(`🕒 Blocking appointment at ${data.time}: Outside clinical hours (${startHour}:00 - ${endHour}:00)`);
      throw new Error(`Doctor Rajani works from ${startHour} AM to ${endHour - 12} PM only.`);
    }
    // -------------------------------------

    // Format: "2026-03-30T14:00:00" (Assuming YYYY-MM-DD and HH:mm)
    const startDateTime = `${data.date}T${data.time}:00`;
    
    // Add 30 minutes for the end time
    const endDateTime = new Date(new Date(startDateTime).getTime() + 30 * 60000).toISOString().split('.')[0];

    const event = {
      summary: `🦷 Dental: ${data.name} (${data.problem})`,
      description: `Patient: ${data.name}\nPhone: ${data.phone}\nProblem: ${data.problem}`,
      start: { dateTime: startDateTime, timeZone: "Asia/Kolkata" },
      end: { dateTime: endDateTime, timeZone: "Asia/Kolkata" },
      reminders: { useDefault: true }
    };

    const response = await calendar.events.insert({
      calendarId: CALENDAR_ID,
      resource: event,
    });

    console.log("✅ Calendar event created successfully!");
    return response.data;
  } catch (error) {
    console.error("❌ Google Calendar error during insertion:", error.message);
    throw error;
  }
}

/**
 * isSlotAvailable
 * Checks if there's an existing event during the requested time.
 */
async function isSlotAvailable(date, time) {
  try {
    const authClient = await getAuthClient();
    const calendar = google.calendar({ version: "v3", auth: authClient });

    const startDateTime = `${date}T${time}:00Z`; // UTC for search
    const endDateTime = new Date(new Date(startDateTime).getTime() + 5 * 60000).toISOString();

    const response = await calendar.events.list({
      calendarId: CALENDAR_ID,
      timeMin: startDateTime,
      timeMax: endDateTime,
      singleEvents: true,
    });

    return (response.data.items || []).length === 0;
  } catch (error) {
    console.error("❌ Error checking calendar availability:", error.message);
    return true; // Fallback to allowed if error
  }
}

/**
 * deleteEvent
 * Searches for an event by name/phone/date and removes it.
 */
async function deleteEvent(data) {
  console.log("🗑️ Searching for calendar event to delete:", data.name);
  
  try {
    const authClient = await getAuthClient();
    const calendar = google.calendar({ version: "v3", auth: authClient });

    // 1. Search for items on that date
    const startOfDay = `${data.date}T00:00:00Z`;
    const endOfDay = `${data.date}T23:59:59Z`;

    const response = await calendar.events.list({
      calendarId: CALENDAR_ID,
      timeMin: startOfDay,
      timeMax: endOfDay,
      q: data.phone || data.name, // Search by phone or name
      singleEvents: true,
    });

    const events = response.data.items || [];
    if (events.length === 0) {
      console.warn("⚠️ No calendar event found to delete.");
      return;
    }

    // 2. Delete the first matching event
    const eventId = events[0].id;
    await calendar.events.delete({
      calendarId: CALENDAR_ID,
      eventId: eventId,
    });

    console.log(`✅ Calendar event deleted successfully (ID: ${eventId})`);
  } catch (error) {
    console.error("❌ Google Calendar error during deletion:", error.message);
    throw error;
  }
}

module.exports = {
  createEvent,
  isSlotAvailable,
  deleteEvent
};
