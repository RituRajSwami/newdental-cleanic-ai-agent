/**
 * ============================================================
 *  summaryService.js — Doctor Briefing Engine
 *
 *  Responsibility:
 *  - Sends AI-generated call summaries to Dr. Rajani's phone
 *  - Includes patient intent, problem, and scheduling status
 * ============================================================
 */

"use strict";

const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * sendDoctorBriefing
 * Sends a condensed 1-sentence briefing of a recently balanced patient call.
 *
 * @param {Object} data - { name, problem, status, summary }
 */
async function sendDoctorBriefing(data) {
  const doctorPhone = process.env.DOCTOR_PHONE;
  if (!doctorPhone) return;

  const { name, problem, status, summary } = data;
  
  // PA Template: Concise, professional, and informative.
  const messageBody = `👨‍⚕️ Clinical Briefing: ${name || "Unknown"}
📍 Status: ${status || "Call In-Progress"}
📝 Summary: ${summary || problem || "Patient discussed dental concerns."}
- Diya (Your Virtual PA)`;

  try {
    console.log(`📱 Delivering briefing to Dr. Rajani Swami...`);
    
    const message = await client.messages.create({
      body: messageBody,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: doctorPhone
    });

    console.log(`✅ Briefing Delivered! SID: ${message.sid}`);
    return message;
  } catch (error) {
    console.error("❌ Briefing delivery failed:", error.message);
  }
}

module.exports = {
  sendDoctorBriefing
};
