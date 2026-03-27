/**
 * ============================================================
 *  reviewService.js — Clinic Growth & Reputation
 *
 *  Responsibility:
 *  - Sends automated post-visit "Thank You" messages
 *  - Includes Google Review link & clinical incentives
 *  - Analyzes feedback for positive/negative sentiment
 * ============================================================
 */

"use strict";

const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * sendReviewRequest
 * Sends a warm review request with a special incentive.
 *
 * @param {string} to - Patient's phone number
 * @param {Object} data - { name }
 */
async function sendReviewRequest(to, data) {
  if (!to) return;

  const { name } = data;
  const reviewLink = process.env.GOOGLE_REVIEW_LINK;
  const incentive = process.env.REVIEW_INCENTIVE;

  // Hinglish Marketing Template: Warm, rewarding, and clear.
  const messageBody = `Namaste ${name}! 🙏 

Umid hai ki aapka aaj ka visit clinic mein bahut achha raha. 

Agar aap humare liye ek chhota sa feedback (Review) likhenge, toh humein bahut khushi hogi!

⭐ Review Likhiye: ${reviewLink}

Khushi ki baat! Aapko agle treatment (Jaise ${incentive}) par special discount milega humari taraf se.

Shukriya! 🦷
- Dental Care Clinic`;

  try {
    console.log(`⭐ Sending Review Request to: ${to}...`);
    
    const message = await client.messages.create({
      body: messageBody,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to
    });

    console.log(`✅ Review Request Sent! SID: ${message.sid}`);
    return message;
  } catch (error) {
    console.error("❌ Review invitation failed:", error.message);
  }
}

module.exports = {
  sendReviewRequest
};
