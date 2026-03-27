/**
 * ============================================================
 *  DENTAL CARE CLINIC — AI Calling Agent
 *  Main Server Entry Point
 *
 *  Author: Dental AI System
 *  Description: Express server that handles all incoming
 *               Twilio webhooks and orchestrates the AI call flow.
 * ============================================================
 */

"use strict";

require("dotenv").config();
const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const path = require("path");
// Serve generated audio files so Twilio can play them to the caller
app.use("/audio", express.static(path.join(__dirname, "recordings")));

// Phase 8: Serve Admin Dashboard
app.use("/admin", express.static(path.join(__dirname, "public/dashboard")));

// ─── Route Imports ─────────────────────────────────────────────
const callHandler = require("./services/callHandler");
const reminderWorker = require("./services/reminderWorker");
const adminService = require("./services/adminService");
const followupService = require("./services/followupService");

// ─── Health Check ──────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    status: "✅ Dental AI Agent is LIVE",
    clinic: process.env.CLINIC_NAME || "Dental Care Clinic",
    time: new Date().toISOString(),
  });
});

// ─── Twilio Webhook Routes ─────────────────────────────────────

/**
 * POST /incoming-call
 * Triggered by Twilio when a patient calls the clinic number.
 * This is where the AI conversation begins.
 */
app.post("/incoming-call", callHandler.handleIncomingCall);

/**
 * POST /handle-recording
 * Triggered by Twilio after capturing the patient's voice snippet.
 */
app.post("/handle-recording", callHandler.handleRecording);

/**
 * POST /call-recording
 * Triggered by Twilio after a call ends with the recording URL.
 */
app.post("/call-recording", callHandler.handleCallRecording);

/**
 * POST /call-status
 * Triggered by Twilio to report call status changes.
 */
app.post("/call-status", callHandler.handleCallStatus);

// ─── Phase 12: Care Mode (Outbound Follow-ups) ────────────────

/**
 * POST /handle-followup
 * Twilio hits this when a patient picks up a Care-Call.
 */
app.post("/handle-followup", callHandler.handleFollowupGreeting);
app.post("/handle-followup-recording", callHandler.handleFollowupRecording);

// ─── Phase 8: Admin API ────────────────────────────────────────

/**
 * GET /api/admin/stats
 * Secure endpoint to fetch clinical analytics.
 */
app.get("/api/admin/stats", async (req, res) => {
  const authHeader = req.headers.authorization;
  const password = authHeader ? authHeader.split(" ")[1] : null;

  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Unauthorized access to clinical data." });
  }

  try {
    const stats = await adminService.getDashboardStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch clinical analytics." });
  }
});

/**
 * GET /admin/patient-history/:phone
 * Returns full clinical history for a patient.
 */
app.get("/admin/patient-history/:phone", async (req, res) => {
  try {
    const history = await googleSheets.getPatientHistory(req.params.phone);
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Start Server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log("╔══════════════════════════════════════════════╗");
  console.log("║   🦷  Dental Care Clinic AI Agent            ║");
  console.log("║   🚀  Server running on port", PORT, "           ║");
  console.log("║   📞  Waiting for patient calls...           ║");
  console.log("╚══════════════════════════════════════════════╝");
  
  // Start the background Schedule Master
  reminderWorker.startReminders();
  
  // Start the Clinical Care Watch
  followupService.triggerDailyFollowups();
});

module.exports = app;
