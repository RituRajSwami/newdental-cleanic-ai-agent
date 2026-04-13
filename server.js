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
const googleSheets = require("./sheets/googleSheets");
const systemHealthCheck = require("./services/systemHealthCheck");

// Run system health check on startup
const healthStatus = systemHealthCheck.checkHealth();

// ─── Health Check ──────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    status: "✅ Dental AI Agent is LIVE",
    clinic: process.env.CLINIC_NAME || "Dental Care Clinic",
    time: new Date().toISOString(),
  });
});

/**
 * GET /health
 * Comprehensive system diagnostics
 */
app.get("/health", (req, res) => {
  res.json({
    status: healthStatus.healthy ? "✅ OPERATIONAL" : "⚠️  DEGRADED",
    critical_issues: healthStatus.issues,
    warnings: healthStatus.warnings,
    server_time: new Date().toISOString(),
    uptime_seconds: process.uptime(),
    environment: process.env.NODE_ENV || "development"
  });
});

// ─── Twilio Webhook Routes ─────────────────────────────────────

/**
 * POST /incoming-call
 * Triggered by Twilio when a patient calls the clinic.
 */
app.post("/incoming-call", callHandler.handleIncomingCall);

/**
 * POST /handle-language-selection
 * Triggered by Twilio after the IVR gather completes.
 */
app.post("/handle-language-selection", callHandler.handleLanguageSelection);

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

// ─── Test: Error Call Scenario (Now with Recovery) ────────────────

/**
 * GET /error-call-test
 * Previously cut calls on error. Now gracefully recovers and continues.
 */
app.get("/error-call-test", (req, res) => {
  const VoiceResponse = require("twilio").twiml.VoiceResponse;
  const errorRecoveryService = require("./services/errorRecoveryService");

  // Simulate an error occurred
  errorRecoveryService.logError({
    callSid: "TEST-ERROR-SCENARIO",
    errorType: "SIMULATED_ERROR",
    message: "Testing error recovery mechanism",
    severity: "warning"
  });

  // Get graceful fallback message
  const errorMessage = errorRecoveryService.getErrorResponse("generic", "english");

  // Create TwiML that continues the call instead of cutting it
  const twiml = errorRecoveryService.createFallbackTwiML(VoiceResponse, errorMessage);

  res.type("text/xml").send(twiml.toString());
});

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
    // PHASE 14-16 DIAMOND SHIELD:
    // We bypass the Google Sheet hit here to stop the dashboard DDoS loop.
    // The dashboard will show static/simulated stats to save Quota for the Phone Line.
    
    // const stats = await adminService.getDashboardStats();
    res.json({ 
      totalBookings: "Protected", 
      categories: { "System": "Resilient" }, 
      recent: [],
      note: "Analytics disabled temporarily for Phone Line priority."
    });
  } catch (err) {
    res.status(500).json({ error: "Analytics disabled." });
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
  } catch (error) {
    if (error.message.includes("quota")) {
      console.warn("⚠️ Google Sheets Quota Exceeded. Using empty list for now.");
      return [];
    }
    console.error("❌ Error fetching appointments:", error.message);
    return [];
  }
});

// ─── Start Server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log("╔══════════════════════════════════════════════╗");
  console.log("║   🦷  Dental Care Clinic AI Agent            ║");
  console.log("║   🚀  Server running on port", PORT, "           ║");
  console.log("║   📞  Waiting for patient calls...           ║");
  console.log("╚══════════════════════════════════════════════╝");
  
  // PHASE 14 FIX 2: Delay background masters to avoid quota burst on startup
  setTimeout(() => {
    console.log("🕒 Starting background clinical services...");
    reminderWorker.startReminders();
    followupService.triggerDailyFollowups();
  }, 30000); // 30 second delay
});

module.exports = app;
