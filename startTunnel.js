/**
 * ============================================================
 *  startTunnel.js — Public Gateway Launcher
 *
 *  Starts a localtunnel, prints the public URL, and 
 *  automatically updates Twilio webhooks.
 *
 *  (Upgraded to Localtunnel for Phase 15 Stability)
 * ============================================================
 */

"use strict";

require("dotenv").config();
const localtunnel = require("localtunnel");
const twilio = require("twilio");

const PORT = process.env.PORT || 3000;
const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;

async function startTunnel() {
  console.log("\n📡 Starting clinical gateway...\n");

  try {
    const tunnel = await localtunnel({ port: PORT });

    console.log("╔══════════════════════════════════════════════════════╗");
    console.log("║           🌐  Public Tunnel ACTIVE                   ║");
    console.log(`║   URL: ${tunnel.url.padEnd(46)}║`);
    console.log("╚══════════════════════════════════════════════════════╝\n");

    // Update Twilio Webhook
    await updateTwilioWebhook(tunnel.url);

    console.log("✅ Ready! Clinical AI is live.");
    
    tunnel.on('close', () => {
      console.log("❌ Tunnel closed. Reconnecting in 5 seconds...");
      setTimeout(startTunnel, 5000);
    });

    tunnel.on('error', (err) => {
      console.error("⚠️ Tunnel Error:", err.message);
      setTimeout(startTunnel, 5000);
    });

  } catch (error) {
    console.error("❌ Tunnel setup failed. Retrying in 5 seconds...", error.message);
    setTimeout(startTunnel, 5000);
  }
}

async function updateTwilioWebhook(url) {
  const client = twilio(ACCOUNT_SID, AUTH_TOKEN);
  const webhookUrl = `${url}/incoming-call`;

  try {
    const incomingPhoneNumbers = await client.incomingPhoneNumbers.list();
    if (incomingPhoneNumbers.length > 0) {
      // Update first found number
      await client.incomingPhoneNumbers(incomingPhoneNumbers[0].sid).update({
        voiceUrl: webhookUrl,
        voiceMethod: "POST",
        statusCallback: `${url}/call-status`,
        statusCallbackMethod: "POST"
      });
      console.log(`🔗 Webhook Auto-Synced: ${webhookUrl}`);
    }
  } catch (err) {
    console.error("⚠️ Webhook update failed:", err.message);
  }
}

// Initial Launch
startTunnel();
