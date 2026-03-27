/**
 * ============================================================
 *  aiBrain.js — Session & Memory Management
 *
 *  Responsibilities:
 *  - Manages multi-turn conversation memory (Sessions)
 *  - Persists session data to disk to survive restarts
 *  - Provides thread-safe access to patient context
 * ============================================================
 */

"use strict";

const fs = require("fs");
const path = require("path");

// Load the Master Prompts (Used by Gemini Service)
const SYSTEM_PROMPT_PATH = path.join(__dirname, "../prompts/conversationPrompt.txt");
let SYSTEM_PROMPT = "You are an AI Dental Receptionist.";
try {
  SYSTEM_PROMPT = fs.readFileSync(SYSTEM_PROMPT_PATH, "utf8");
} catch (e) { console.error("⚠️ System Prompt not found at:", SYSTEM_PROMPT_PATH); }

// In-memory sessions
let conversationSessions = {};
const dataDir = path.join(__dirname, "../data");
const SESSIONS_FILE = path.join(dataDir, "sessions.json");

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Load sessions from file on startup
try {
  if (fs.existsSync(SESSIONS_FILE)) {
    conversationSessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, "utf8"));
  }
} catch (e) {
  if (process.env.VERBOSE_LOGGING === "true") console.warn("ℹ️ No existing sessions found. Starting fresh.");
}

/**
 * saveSessions
 * Persists everything to disk.
 */
function saveSessions() {
  try {
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(conversationSessions, null, 2));
  } catch (e) { console.warn("⚠️ Could not save sessions to file:", e.message); }
}

/**
 * initSession
 */
function initSession(callSid) {
  conversationSessions[callSid] = {
    messages: [
      { role: "assistant", content: "Namaste! Dental Care Clinic mein aapka swagat hai. Main Diya hoon, aapki AI receptionist. Main aapki kaise madad kar sakti hoon?" }
    ],
    appointmentData: {
      name: null,
      phone: null,
      problem: null,
      date: null,
      time: null
    },
    emotion: "neutral",
    language: "hinglish",
    bookingComplete: false,
    startTime: new Date().toISOString()
  };
  saveSessions();
  if (process.env.VERBOSE_LOGGING === "true") console.log(`🧠 New session created for call: ${callSid}`);
  return conversationSessions[callSid];
}

/**
 * getSession
 */
function getSession(callSid) {
  if (!conversationSessions[callSid]) {
    return initSession(callSid);
  }
  return conversationSessions[callSid];
}

/**
 * endSession
 */
function endSession(callSid) {
  if (conversationSessions[callSid]) {
    // Optional: Archive instead of delete
    delete conversationSessions[callSid];
    saveSessions();
    if (process.env.VERBOSE_LOGGING === "true") console.log(`🧹 Session cleaned up for call: ${callSid}`);
  }
}

module.exports = {
  initSession,
  getSession,
  endSession,
  SYSTEM_PROMPT
};
