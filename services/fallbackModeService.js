/**
 * ============================================================
 *  fallbackModeService.js — Graceful Degradation Without APIs
 *
 *  When OpenAI/ElevenLabs/Google credentials are placeholders,
 *  this service provides mock responses to keep the system running
 * ============================================================
 */

"use strict";

const fs = require("fs");

/**
 * isCredentialValid
 * Checks if a credential value is a real API key or just a placeholder
 */
function isCredentialValid(value, expectedPrefix = "") {
  if (!value) return false;
  if (value.includes("your_")) return false;
  if (value.includes("placeholder")) return false;
  if (value.includes("add_your")) return false;
  if (value.startsWith("sk_test_")) return false; // Test keys are not valid
  if (expectedPrefix && !value.startsWith(expectedPrefix)) return false;
  return true;
}

/**
 * getCredentialStatus
 * Returns status of all optional credentials
 */
function getCredentialStatus() {
  return {
    openai: isCredentialValid(process.env.OPENAI_API_KEY, "sk_"),
    elevenlabs: isCredentialValid(process.env.ELEVENLABS_API_KEY, "sk_"),
    elevenlabsVoiceId: isCredentialValid(process.env.ELEVENLABS_VOICE_ID),
    googleSheets: isCredentialValid(process.env.GOOGLE_SHEETS_SPREADSHEET_ID),
  };
}

/**
 * getMockAIResponse
 * Returns a realistic mock response when Gemini/OpenAI isn't available
 */
async function getMockAIResponse(userInput = "", language = "hinglish") {
  console.log("🎭 Using MOCK AI Response (API credentials missing)");

  // Simulate thinking time
  await new Promise(resolve => setTimeout(resolve, 500));

  const responses = {
    english: {
      default: "Thank you for calling. I'm Diya from Dental Care Clinic. How can I help you today? Would you like to book an appointment or have any concerns?",
      greeting: "Hello! Welcome to Dental Care Clinic. This is Diya speaking. Do you need an appointment?",
      emergency: "I understand you have an urgent concern. Let me connect you with the doctor right away.",
    },
    hindi: {
      default: "Namaste! Main Dental Care Clinic se Diya hoon. Aap kaise hain? Aapko appointment lena hai ya koi aur sawaal hai?",
      greeting: "Namaste! Dental Care Clinic mein swagat hai. Main Diya hoon. Kya aap appointment lena chahte ho?",
      emergency: "Main samajh gayi ki aapko turant madad chahiye. Main aapko doctor se connect karta hoon.",
    },
    hinglish: {
      default: "Hello! Main Diya hoon, Dental Care Clinic se. Aap kaisa hoon? Appointment chahiye ya koi problem hai?",
      greeting: "Namaste! Dental Care Clinic mein welcome hai. Main Diya, aapka AI receptionist. Kya main aapki help kar sakti hoon?",
      emergency: "I understand aapko urgent help chahiye. Abhi doctor se connect karte hain!",
    }
  };

  const lang = language || "hinglish";
  const responseKey = userInput.toLowerCase().includes("help") || userInput.toLowerCase().includes("emergency") 
    ? "emergency" 
    : userInput.toLowerCase().includes("hi") || userInput.toLowerCase().includes("hello")
    ? "greeting"
    : "default";

  return {
    reply: responses[lang] ? responses[lang][responseKey] : responses.hinglish.default,
    emotion: "helpful",
    language: lang,
    appointmentData: {
      name: "Patient",
      phone: "",
      date: "",
      time: "",
      problem: "General consultation",
    },
    shouldTransfer: false,
    isSevereEmergency: false,
    bookingComplete: false,
    isEmergency: false,
    isCancellation: false,
    isRescheduling: false,
    bookingStep: "gathering_info",
    _isMockResponse: true,
    _reason: "API credentials not configured (running in fallback mode)"
  };
}

/**
 * createMockAudioFile
 * Creates a dummy audio file when TTS is not available
 */
function createMockAudioFile(outputPath) {
  console.log("🎭 Creating MOCK audio file (ElevenLabs credentials missing)");
  
  // Create a minimal valid MP3 file (ID3 tags)
  const buffer = Buffer.from([
    0xFF, 0xFB, 0x90, 0x00, // MP3 frame header
    0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00 // ID3 header
  ]);

  try {
    fs.writeFileSync(outputPath, buffer);
    console.log(`✓ Mock audio created at: ${outputPath}`);
    return outputPath;
  } catch (error) {
    console.error("✗ Failed to create mock audio:", error.message);
    return null;
  }
}

/**
 * getMockTranscription
 * Returns a mock transcription when OpenAI is not available
 */
async function getMockTranscription() {
  console.log("🎭 Using MOCK transcription (OpenAI credentials missing)");

  const mockInputs = [
    "Hello, I would like to book an appointment for next Monday at 2 PM",
    "Hi, I have a toothache and need to see the dentist urgently",
    "I need a cleaning appointment",
    "Can I reschedule my appointment?",
    "I would like to book an appointment please"
  ];

  // Return a random mock input each time
  const randomInput = mockInputs[Math.floor(Math.random() * mockInputs.length)];
  console.log(`🎤 Mock transcription: "${randomInput}"`);
  
  return randomInput;
}

/**
 * logFallbackMode
 * Logs that the system is running in fallback mode
 */
function logFallbackMode(feature) {
  const status = getCredentialStatus();
  const missing = [];
  
  if (!status.openai) missing.push("OpenAI (Speech-to-Text)");
  if (!status.elevenlabs) missing.push("ElevenLabs (Text-to-Speech)");
  if (!status.googleSheets) missing.push("Google Sheets");

  if (missing.length > 0) {
    console.warn(`\n⚠️  FALLBACK MODE: Missing credentials for: ${missing.join(", ")}`);
    console.warn(`   System will use mock responses to continue.\n`);
  }
}

module.exports = {
  isCredentialValid,
  getCredentialStatus,
  getMockAIResponse,
  createMockAudioFile,
  getMockTranscription,
  logFallbackMode
};
