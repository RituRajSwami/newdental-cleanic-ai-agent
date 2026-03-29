/**
 * ============================================================
 *  callMe.js — Trigger an Outbound Test Call
 *
 *  Run this to have the AI call YOUR phone.
 *  It grabs the active ngrok URL from your Twilio number
 *  and initiates a call.
 * ============================================================
 */

"use strict";

require("dotenv").config();
const twilio = require("twilio");

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;
const CLINIC_PHONE = process.env.CLINIC_PHONE_NUMBER; // Your +91 number

async function triggerOutboundCall() {
  console.log(`\n☎️  Initiating call to ${CLINIC_PHONE} from ${TWILIO_PHONE}...\n`);

  try {
    const client = twilio(ACCOUNT_SID, AUTH_TOKEN);

    // 1. Get the current webhook URL from your Twilio number (set by startTunnel.js)
    const numbers = await client.incomingPhoneNumbers.list({ phoneNumber: TWILIO_PHONE });
    if (numbers.length === 0) {
      throw new Error(`Could not find Twilio number ${TWILIO_PHONE} in your account.`);
    }

    const currentWebhookUrl = numbers[0].voiceUrl;
    if (!currentWebhookUrl || (!currentWebhookUrl.includes("ngrok") && !currentWebhookUrl.includes("loca.lt"))) {
      throw new Error("Webhook URL is not set to a public tunnel (ngrok/localtunnel). Did you run 'npm run tunnel'?");
    }

    console.log(`🔗 Using TwiML URL: ${currentWebhookUrl}`);

    // 2. Trigger the call
    const call = await client.calls.create({
      url: currentWebhookUrl,
      to: CLINIC_PHONE,
      from: TWILIO_PHONE,
    });

    console.log("╔══════════════════════════════════════════════════╗");
    console.log("║     ✅  OUTBOUND CALL TRIGGERED SUCCESSFULY       ║");
    console.log("╠══════════════════════════════════════════════════╣");
    console.log(`║  Status : ${call.status.padEnd(35)}║`);
    console.log(`║  Call ID: ${call.sid.padEnd(35)}║`);
    console.log("╚══════════════════════════════════════════════════╝\n");
    console.log("📱 Your phone should be ringing right now!");

  } catch (error) {
    console.error("❌ Failed to trigger call:", error.message);
    if (error.code === 21215) {
      console.log("\n⚠️ Twilio Trial Error: You can only call verified numbers!");
      console.log("If your +91 number is not verified on Twilio, Twilio will block this call.");
    }
  }
}

triggerOutboundCall();
