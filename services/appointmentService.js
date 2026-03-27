/**
 * ============================================================
 *  appointmentService.js — Appointment Booking Logic
 *
 *  Handles:
 *  - Collecting patient details (Name, Phone, Problem, Date, Time)
 *  - Validating inputs
 *  - Generating confirmation messages
 *  - Triggering Google Sheets save
 *
 *  (Full implementation in Phase 5)
 * ============================================================
 */

"use strict";

const { saveAppointment } = require("../sheets/googleSheets");
const moment = require("moment");

/**
 * APPOINTMENT FIELDS
 * Tracks which fields have been collected.
 */
const REQUIRED_FIELDS = ["name", "phone", "problem", "date", "time"];

/**
 * isComplete
 * Check if all appointment fields have been filled.
 *
 * @param {Object} data - Appointment data object
 * @returns {boolean}
 */
function isComplete(data) {
  return REQUIRED_FIELDS.every((field) => data[field] !== null && data[field] !== undefined);
}

/**
 * getMissingField
 * Returns the next field we need to ask the patient about.
 *
 * @param {Object} data - Current appointment data
 * @returns {string|null} - Field name or null if all complete
 */
function getMissingField(data) {
  return REQUIRED_FIELDS.find((field) => !data[field]) || null;
}

/**
 * getFieldPrompt
 * Returns the question to ask for each missing field.
 * Bilingual (Hindi + English).
 *
 * @param {string} field - Field name
 * @returns {string} Question to ask
 */
function getFieldPrompt(field) {
  const prompts = {
    name: "Aapka naam kya hai? What is your name?",
    phone: "Aapka phone number kya hai? What is your phone number?",
    problem:
      "Aapko kya problem hai? What is the reason for your visit? For example: tooth pain, cleaning, checkup.",
    date: "Aap kab aana chahte hain? Which date would you prefer? For example: kal, Monday, March 30th.",
    time: "Aap kitne baje aana chahte hain? What time would you prefer? Morning, afternoon, or evening?",
  };
  return prompts[field] || "Please provide more details.";
}

/**
 * buildConfirmation
 * Creates the final confirmation message after all details collected.
 *
 * @param {Object} data - Complete appointment data
 * @returns {string} Confirmation message
 */
function buildConfirmation(data) {
  return (
    `Aapki appointment book ho gayi hai! Your appointment has been successfully booked! ` +
    `Name: ${data.name}. ` +
    `Problem: ${data.problem}. ` +
    `Date: ${data.date}. ` +
    `Time: ${data.time}. ` +
    `Aapka shukriya! Thank you for calling Dental Care Clinic. Have a great day!`
  );
}

/**
 * finalizeBooking
 * Called when all appointment fields are collected.
 * Saves to Google Sheets and returns confirmation message.
 *
 * @param {Object} data - Complete appointment data
 * @returns {string} Confirmation message
 */
async function finalizeBooking(data) {
  try {
    // Save to Google Sheet
    await saveAppointment(data);
    console.log("✅ Appointment saved to Google Sheet:", data);

    return buildConfirmation(data);
  } catch (error) {
    console.error("❌ Error saving appointment:", error.message);
    return "Your appointment has been noted. We will confirm via a follow-up call.";
  }
}

module.exports = {
  isComplete,
  getMissingField,
  getFieldPrompt,
  buildConfirmation,
  finalizeBooking,
};
