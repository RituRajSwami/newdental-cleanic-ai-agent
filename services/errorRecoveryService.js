/**
 * ============================================================
 *  errorRecoveryService.js — Graceful Error Handling
 *
 *  Provides fallback responses and recovery mechanisms
 *  when application errors occur during calls.
 * ============================================================
 */

"use strict";

/**
 * getErrorResponse
 * Returns a user-friendly error response based on language and error type
 */
function getErrorResponse(errorType = "generic", language = "english") {
  const responses = {
    generic: {
      english: "I apologize for the technical difficulty. Let me try again. What is your appointment need?",
      hindi: "Mujhe khed hai technical pareshani aayi. Dobara koshish karte hain. Aapka appointment ke liye kya zaroorat hai?",
      hinglish: "Mujhe khed hai. Technical problem aayi. Dobara try karte hain. Aap kya chahte ho?"
    },
    googleSheets: {
      english: "I'm having trouble accessing the appointment system, but I'm still here to help. Can you tell me your desired appointment date and time?",
      hindi: "Appointment system mein problem aa rahi hai, lekin main aapki madad ke liye hoon. Aap kaun sa din pasand karte ho?",
      hinglish: "Calendar system mein problem hai, par main aapka help kar sakti hoon. Aap kaun sa date chahte ho?"
    },
    speechToText: {
      english: "I didn't quite catch that. Could you please repeat what you said?",
      hindi: "Main samajh nahi paayi. Kripya dobara kehiye.",
      hinglish: "I didn't understand. Kripya dobara boliye."
    },
    emailSMS: {
      english: "Your appointment has been noted. There was a small issue sending confirmation, but your booking is secure. You'll receive details shortly.",
      hindi: "Aapka appointment note ho gaya. Confirmation mein ek choti pareshani aayi, par aapka booking safe hai.",
      hinglish: "Appointment lock ho gaya. Confirmation SMS mein problem aayi, par booking secure hai."
    }
  };

  return responses[errorType]?.[language] || responses.generic[language];
}

/**
 * createFallbackTwiML
 * Creates a TwiML response that continues the call instead of hanging up
 */
function createFallbackTwiML(VoiceResponse, errorMessage, session = {}) {
  const twiml = new VoiceResponse();
  const voice = session.language === "english" ? "Polly.Joanna" : "Polly.Aditi";
  const langCode = session.language === "english" ? "en-US" : "hi-IN";

  twiml.say({ voice, language: langCode }, errorMessage);
  
  // Give user another chance to respond
  twiml.record({
    action: "/handle-recording",
    method: "POST",
    maxLength: 7,
    timeout: 3.0,
    trim: "trim-silence",
    playBeep: true,
  });

  return twiml;
}

/**
 * logError
 * Structured error logging with context
 */
function logError(errorContext = {}) {
  const { 
    callSid = "UNKNOWN", 
    errorType = "GENERIC", 
    message = "", 
    severity = "warning" 
  } = errorContext;

  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${errorType}] Call: ${callSid} - ${message}`;

  if (severity === "critical") {
    console.error("🚨 CRITICAL ERROR:", logMessage);
  } else if (severity === "error") {
    console.error("❌", logMessage);
  } else {
    console.warn("⚠️", logMessage);
  }

  // Optional: Send to external logging service
  // Could integrate with Sentry, DataDog, etc.
}

/**
 * retryWithBackoff
 * Retry a function with exponential backoff
 */
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 300) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries) throw error;
      
      const delay = baseDelay * Math.pow(2, attempt - 1);
      console.log(`⏳ Retry attempt ${attempt}/${maxRetries} in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

module.exports = {
  getErrorResponse,
  createFallbackTwiML,
  logError,
  retryWithBackoff
};
