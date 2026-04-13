/**
 * ============================================================
 *  systemHealthCheck.js — Diagnostic & Configuration Check
 *
 *  Validates all required credentials on startup
 *  Provides fallback behaviors when credentials are missing
 * ============================================================
 */

"use strict";

const fs = require("fs");
const path = require("path");

const REQUIRED_VARS = {
  "TWILIO_ACCOUNT_SID": "Twilio Account SID",
  "TWILIO_AUTH_TOKEN": "Twilio Auth Token",
  "TWILIO_PHONE_NUMBER": "Twilio Phone Number",
  "GEMINI_API_KEY": "Google Gemini API Key",
  "DOCTOR_PHONE": "Doctor's Phone Number",
  "ADMIN_PASSWORD": "Admin Password"
};

const OPTIONAL_VARS = {
  "OPENAI_API_KEY": "OpenAI API Key (for Whisper)",
  "ELEVENLABS_API_KEY": "ElevenLabs API Key",
  "ELEVENLABS_VOICE_ID": "ElevenLabs Voice ID",
  "GOOGLE_SHEETS_SPREADSHEET_ID": "Google Sheets ID",
  "GOOGLE_REVIEW_LINK": "Google Review Link"
};

function checkHealth() {
  console.log("\n═══════════════════════════════════════════════════════════");
  console.log("🏥 SYSTEM HEALTH CHECK");
  console.log("═══════════════════════════════════════════════════════════\n");

  const issues = [];
  const warnings = [];

  // Check Required Variables
  console.log("✅ REQUIRED CREDENTIALS:");
  for (const [key, label] of Object.entries(REQUIRED_VARS)) {
    const value = process.env[key];
    if (value && value !== "your_" && !value.startsWith("your_")) {
      console.log(`  ✓ ${label.padEnd(30)} ... OK`);
    } else {
      console.log(`  ✗ ${label.padEnd(30)} ... MISSING`);
      issues.push(`Missing: ${label}`);
    }
  }

  // Check Optional Variables
  console.log("\n⚠️  OPTIONAL FEATURES:");
  for (const [key, label] of Object.entries(OPTIONAL_VARS)) {
    const value = process.env[key];
    if (value && !value.startsWith("your_")) {
      console.log(`  ✓ ${label.padEnd(30)} ... ENABLED`);
    } else {
      console.log(`  ○ ${label.padEnd(30)} ... disabled (fallback modes active)`);
      warnings.push(`${label} - System will use fallback responses`);
    }
  }

  // Summary
  console.log("\n═══════════════════════════════════════════════════════════");
  if (issues.length === 0) {
    console.log("✅ ALL CRITICAL SYSTEMS OPERATIONAL\n");
    return { healthy: true, issues: [], warnings };
  } else {
    console.log("❌ CONFIGURATION ERRORS:\n");
    issues.forEach((issue, i) => {
      console.log(`  ${i + 1}. ${issue}`);
    });
    console.log("\n" + "═".repeat(59) + "\n");
    return { healthy: false, issues, warnings };
  }
}

function logMissingCredentialWarning(feature) {
  console.warn(`\n⚠️  WARNING: ${feature} is disabled due to missing credentials.`);
  console.warn(`   System will use fallback text responses instead.\n`);
}

module.exports = {
  checkHealth,
  logMissingCredentialWarning
};
