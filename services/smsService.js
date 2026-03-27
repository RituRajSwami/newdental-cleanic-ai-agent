/**
 * ============================================================
 *  smsService.js — Automated Patient Notifications
 *
 *  Responsibility:
 *  - Sends appointment confirmation SMS via Twilio
 *  - Handles bilingual (Hindi/English) templates
 *  - Logs message status for clinical oversight
 * ============================================================
 */

"use strict";

const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * sendBookingConfirmation
 * Sends a friendly text message with appointment details.
 *
 * @param {string} to - Patient's phone number
 * @param {Object} data - { name, problem, date, time }
 */
async function sendBookingConfirmation(to, data) {
  if (!to) {
    console.warn("⚠️ Cannot send SMS: Missing destination phone number.");
    return;
  }

  const { name, date, time } = data;
  
  // Hinglish Template: Friendly, professional, and clear.
  const messageBody = `Namaste ${name}! 🙏 

Aapka appointment confirmed hai:
📅 Date: ${date || "Confirmed"}
⏰ Time: ${time || "As discussed"}
📍 Location: Dental Care Clinic

Hum aapka intezaar karenge!
See you soon. 🦷
- Dental Care Clinic`;

  try {
    console.log(`📱 Sending confirmation SMS to: ${to}...`);
    
    const message = await client.messages.create({
      body: messageBody,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to
    });

    console.log(`✅ SMS Sent! SID: ${message.sid}`);
    return message;
  } catch (error) {
    console.error("❌ SMS Delivery Failed:", error.message);
    throw error;
  }
}

module.exports = {
  sendBookingConfirmation
};
