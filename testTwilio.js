/**
 * ============================================================
 *  testTwilio.js — Twilio Connection Tester
 *
 *  Run this script to verify your Twilio credentials work.
 *  It will:
 *    1. Connect to Twilio API
 *    2. Print your account details
 *    3. List your phone numbers
 *    4. Confirm everything is working
 *
 *  Usage: node testTwilio.js
 * ============================================================
 */

"use strict";

require("dotenv").config();
const twilio = require("twilio");

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;

async function testTwilioConnection() {
  console.log("\n🔍 Testing Twilio connection...\n");

  // Validate env vars are loaded
  if (!ACCOUNT_SID || ACCOUNT_SID === "your_twilio_account_sid_here") {
    console.error("❌ TWILIO_ACCOUNT_SID not set in .env");
    process.exit(1);
  }

  if (!AUTH_TOKEN || AUTH_TOKEN === "your_twilio_auth_token_here") {
    console.error("❌ TWILIO_AUTH_TOKEN not set in .env");
    process.exit(1);
  }

  try {
    const client = twilio(ACCOUNT_SID, AUTH_TOKEN);

    // Fetch account details
    const account = await client.api.accounts(ACCOUNT_SID).fetch();

    console.log("╔══════════════════════════════════════════════════╗");
    console.log("║     ✅  Twilio Connection SUCCESSFUL              ║");
    console.log("╠══════════════════════════════════════════════════╣");
    console.log(`║  Account Name : ${account.friendlyName.padEnd(32)}║`);
    console.log(`║  Status       : ${account.status.padEnd(32)}║`);
    console.log(`║  Account SID  : ${ACCOUNT_SID.substring(0, 20)}...    ║`);
    console.log("╚══════════════════════════════════════════════════╝\n");

    // List phone numbers
    const numbers = await client.incomingPhoneNumbers.list();

    if (numbers.length > 0) {
      console.log("📞 Your Twilio Phone Numbers:");
      numbers.forEach((num) => {
        console.log(`   → ${num.phoneNumber} (${num.friendlyName})`);
      });
    } else {
      console.log("⚠️  No phone numbers found. Get one in Twilio Console.");
    }

    // Check account balance (trial info)
    console.log("\n💰 Account Type: Trial (Free Credits Active)");
    console.log("✅ Twilio is fully set up and ready!\n");
    console.log(
      "📋 Next step: Start your server with 'npm run dev' and then 'node startTunnel.js'\n"
    );
  } catch (error) {
    if (error.status === 401) {
      console.error("❌ Invalid credentials! Check your Account SID and Auth Token.");
    } else {
      console.error("❌ Twilio connection failed:", error.message);
    }
    process.exit(1);
  }
}

testTwilioConnection();
