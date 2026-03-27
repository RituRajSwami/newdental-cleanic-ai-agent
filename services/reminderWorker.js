/**
 * ============================================================
 *  reminderWorker.js — Clinical Reminder Engine
 *
 *  Responsibility:
 *  - Periodically scans the appointment sheet or calendar
 *  - Identifies appointments scheduled for tomorrow (~24h away)
 *  - Sends automated SMS reminders to patients
 * ============================================================
 */

"use strict";

const cron = require("node-cron");
const googleSheets = require("../sheets/googleSheets");
const smsService = require("./smsService");
const reviewService = require("./reviewService");
const moment = require("moment");

/**
 * startReminders
 * Configures the cron job to run every hour at minute 0.
 * '0 * * * *' = Every hour
 */
function startReminders() {
  console.log("🕒 Reminder Worker initiated. Monitoring clinical schedule...");

  // Run every hour
  cron.schedule("0 * * * *", async () => {
    console.log("🕒 Hourly check: Sending appointment reminders...");
    
    try {
      const appointments = await googleSheets.getAppointments();
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      const todayStr = new Date().toISOString().split('T')[0];

      const tasks = [];
      const now = moment();

      // Loop through spreadsheet rows (skipping header)
      for (let i = 1; i < appointments.length; i++) {
        const [name, phone, problem, date, time] = appointments[i];
        
        // --- 1. Upcoming Reminders (Tomorrow) ---
        if (date === tomorrowStr) {
          console.log(`📱 Sending reminder to: ${name} (${phone}) for ${date}`);
          tasks.push(
            smsService.sendBookingConfirmation(phone, {
              name, date, time, isReminder: true
            })
          );
        }

        // --- 2. Post-Visit Feedback (Today, ~2 hours ago) ---
        if (date === todayStr) {
          // If the appointment time was roughly 2 hours ago
          const apptTime = moment(time, "HH:mm");
          const diffHours = now.diff(apptTime, 'hours');

          // We only send if it was exactly 2 hours ago (to avoid spamming every hour)
          if (diffHours === 2) {
             console.log(`⭐ Sending Review Request to: ${name} (${phone}) for visit today at ${time}`);
             tasks.push(
               reviewService.sendReviewRequest(phone, { name })
             );
          }
        }
      }

      await Promise.allSettled(tasks);
      console.log("✅ Hourly schedule check complete.");
    } catch (error) {
      console.error("❌ Reminder Worker Error:", error.message);
    }
  });
}

module.exports = {
  startReminders
};
