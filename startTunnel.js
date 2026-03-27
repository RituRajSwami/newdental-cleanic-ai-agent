/**
 * ============================================================
 *  startTunnel.js — ngrok Tunnel Launcher
 *
 *  Starts ngrok, prints the public URL, and automatically
 *  updates Twilio's webhook to point at our new tunnel URL.
 *
 *  Run this alongside your server:
 *    Terminal 1: npm run dev (starts server on port 3000)
 *    Terminal 2: node startTunnel.js (creates public URL)
 * ============================================================
 */

"use strict";

require("dotenv").config();
const ngrok = require("ngrok");
const twilio = require("twilio");

const PORT = process.env.PORT || 3000;
const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;

async function startTunnel() {
  console.log("\n📡 Starting ngrok tunnel...\n");

  try {
    // Start ngrok tunnel pointing to our local server
    const url = await ngrok.connect({
      addr: PORT,
      region: "us",
      authtoken: process.env.NGROK_AUTHTOKEN
    });

    console.log("╔══════════════════════════════════════════════════════╗");
    console.log("║           🌐  ngrok Tunnel ACTIVE                    ║");
    console.log(`║   Public URL: ${url.padEnd(38)}║`);
    console.log("╚══════════════════════════════════════════════════════╝\n");

    // Automatically update Twilio webhook
    await updateTwilioWebhook(url);

    console.log("✅ Everything is ready! Your AI is waiting for calls.");
    console.log(
      `\n📞 Test by calling: ${TWILIO_PHONE || "your Twilio number"}\n`
    );
  } catch (error) {
    console.error("❌ ngrok error:", error.message);
    console.log("\n💡 Make sure your server is running: npm run dev");
    process.exit(1);
  }
}

/**
 * updateTwilioWebhook
 * Points Twilio phone number to our server's /incoming-call endpoint.
 */
async function updateTwilioWebhook(publicUrl) {
  const client = twilio(ACCOUNT_SID, AUTH_TOKEN);
  const webhookUrl = `${publicUrl}/incoming-call`;
  const statusCallbackUrl = `${publicUrl}/call-status`;

  try {
    // Find the phone number in Twilio account
    const incomingPhoneNumbers = await client.incomingPhoneNumbers.list();

    if (incomingPhoneNumbers.length === 0) {
      console.log(
        "⚠️  No Twilio numbers found. Please add a number in your Twilio Console."
      );
      return;
    }

    const phoneNumber = incomingPhoneNumbers[0]; // Use first number

    // Update the webhook
    await client
      .incomingPhoneNumbers(phoneNumber.sid)
      .update({
        voiceUrl: webhookUrl,
        voiceMethod: "POST",
        statusCallback: statusCallbackUrl,
        statusCallbackMethod: "POST",
      });

    console.log(`\n🔗 Twilio Webhook Updated:`);
    console.log(`   Phone Number : ${phoneNumber.phoneNumber}`);
    console.log(`   Incoming Call: ${webhookUrl}`);
    console.log(`   Status       : ${statusCallbackUrl}\n`);
  } catch (error) {
    console.error("❌ Twilio webhook update failed:", error.message);
    console.log(
      "\n💡 Manually set webhook in Twilio Console:",
      `${publicUrl}/incoming-call`
    );
  }
}

startTunnel();
