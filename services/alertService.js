/**
 * ============================================================
 *  alertService.js — Clinical Crisis Notifications
 *
 *  Responsibility:
 *  - Sends instant emergency alerts to the doctor
 *  - Includes patient name, crisis type, and severity
 * ============================================================
 */

"use strict";

const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * triggerDoctorAlert
 * Sends a high-priority SMS to the doctor when an emergency is detected.
 *
 * @param {Object} patientData - { name, phone, problem, severity }
 */
async function triggerDoctorAlert(patientData) {
  const doctorPhone = process.env.DOCTOR_PHONE;
  if (!doctorPhone) {
    console.warn("⚠️ Cannot send alert: Missing DOCTOR_PHONE in environment.");
    return;
  }

  const { name, phone, problem } = patientData;
  
  // Crisis Template: Urgent and detailed.
  const alertBody = `🚨 CRISIS ALERT: Dental Emergency! 🚨

Patient: ${name || "Unknown"}
Phone: ${phone || "N/A"}
Condition: ${problem || "Severe Trauma"}

Patient is on the line now. Diya is attempting Triage...
- Dental AI Sentinel`;

  try {
    console.log(`🏥 SENDING EMERGENCY ALERT to Dr. Rajani Swami (${doctorPhone})...`);
    
    const message = await client.messages.create({
      body: alertBody,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: doctorPhone
    });

    console.log(`✅ Doctor Alert Sent! SID: ${message.sid}`);
    return message;
  } catch (error) {
    console.error("❌ Doctor alert delivery failed:", error.message);
  }
}

module.exports = {
  triggerDoctorAlert
};
