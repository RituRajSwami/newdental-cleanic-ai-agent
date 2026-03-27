/**
 * ============================================================
 *  followupService.js — Post-Surgical Care Engine
 *
 *  Responsibility:
 *  - Scans clinic records for yesterday's major surgeries
 *  - Initiates automated check-in calls via Twilio
 *  - Triggers the Care-AI persona for healing triage
 * ============================================================
 */

"use strict";

const twilio = require("twilio");
const cron = require("node-cron");
const googleSheets = require("../sheets/googleSheets");
const moment = require("moment");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * triggerDailyFollowups
 * Scans for patients who had Major Procedures yesterday and calls them.
 */
async function triggerDailyFollowups() {
  const hour = process.env.FOLLOWUP_TIME || 10;
  
  // Schedule to run every day at the configured hour
  cron.schedule(`0 ${hour} * * *`, async () => {
    console.log(`🕒 Morning clinical scan: Triggering post-surgical follow-ups...`);

    try {
      const appointments = await googleSheets.getAppointments();
      const yesterdayStr = moment().subtract(1, 'days').format('YYYY-MM-DD');
      
      const majorProcedures = ["Extraction", "RCT", "Surgery", "Braces", "Implant"];
      const tasks = [];

      // Skip header
      for (let i = 1; i < appointments.length; i++) {
        const [name, phone, problem, date] = appointments[i];

        // Match yesterday + major procedure
        const isMajor = majorProcedures.some(proc => 
          (problem || "").toLowerCase().includes(proc.toLowerCase())
        );

        if (date === yesterdayStr && isMajor) {
          console.log(`🏥 Initiating CARE-CALL to: ${name} (${phone}) for ${problem}`);
          tasks.push(makeOutboundCareCall(phone, name));
        }
      }

      await Promise.allSettled(tasks);
      console.log("✅ Daily clinical follow-up scan complete.");
    } catch (error) {
       console.error("❌ Follow-up loop error:", error.message);
    }
  });
}

/**
 * makeOutboundCareCall
 * Starts a Twilio call that points to our AI Follow-up handler.
 */
async function makeOutboundCareCall(to, name) {
  if (!to) return;
  
  // The URL Twilio will hit when the patient picks up
  const callbackUrl = `${process.env.NGROK_URL || "http://localhost:3000"}/handle-followup?name=${encodeURIComponent(name)}`;

  try {
    const call = await client.calls.create({
      url: callbackUrl,
      to: to,
      from: process.env.TWILIO_PHONE_NUMBER,
    });
    console.log(`✅ Outbound Care Call initiated (SID: ${call.sid})`);
    return call;
  } catch (error) {
    console.error(`❌ Failed to start care-call to ${to}:`, error.message);
  }
}

module.exports = {
  triggerDailyFollowups
};
