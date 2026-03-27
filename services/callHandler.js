/**
 * ============================================================
 *  callHandler.js — Incoming Call Flow Orchestrator
 *
 *  This is the brain's coordinator. It:
 *  1. Receives call from Twilio
 *  2. Greets the patient
 *  3. Passes voice to Whisper (STT)
 *  4. Sends transcript to GPT-4o AI Brain
 *  5. Converts response to speech (ElevenLabs)
 *  6. Plays audio back to patient
 * ============================================================
 */

"use strict";

const twilio = require("twilio");
const VoiceResponse = twilio.twiml.VoiceResponse;
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { v4: uuidv4 } = require("uuid");
const speechToText = require("./speechToText");
const aiBrain = require("./sessionManager");
const textToSpeech = require("./textToSpeech");
const geminiService = require("./geminiService");
const smsService = require("./smsService");
const googleSheets = require("../sheets/googleSheets");
const calendarService = require("./calendarService");
const alertService = require("./alertService");
const summaryService = require("./summaryService");

// Phase 12: Care Mode Prompt
const CARE_PROMPT = fs.readFileSync(path.join(__dirname, "../prompts/carePrompt.txt"), "utf8");

/**
 * handleIncomingCall
 * Called when a patient first dials the clinic number.
 * Plays the bilingual greeting and starts listening.
 */
async function handleIncomingCall(req, res) {
  const callSid = req.body.CallSid;
  const patientPhone = req.body.From;
  console.log("📞 Incoming call received:", req.body);

  // Initialize a fresh AI memory session for this caller
  aiBrain.initSession(callSid);
  const session = aiBrain.getSession(callSid);

  // --- Phase 13: Clinical History Brain ---
  let welcomeText = "Welcome to the Dental Care Clinic. I am Diya, your clinical assistant. Main aapka appointment book karne mein help kar sakti hoon. Aapka naam kya hai? And what is the problem?";
  
  try {
    const history = await googleSheets.getPatientHistory(patientPhone);
    if (history.appointments && history.appointments.length > 0) {
      const lastVisit = history.appointments[history.appointments.length - 1];
      session.history = JSON.stringify(history); // Store for Gemini context
      session.appointmentData.name = lastVisit.name; // Pre-fill name

      welcomeText = `Namaste ${lastVisit.name}! Welcome back to Dental Care Clinic. I'm Diya. Pichli baar aap ${lastVisit.problem} ke liye aaye the. Aaj main aapki kya help kar sakti hoon?`;
      console.log(`🧠 Recognized returning patient: ${lastVisit.name}`);
    }
  } catch (err) {
    console.error("⚠️ History retrieval failed:", err.message);
  }
  // -----------------------------------------

  const twiml = new VoiceResponse();
  twiml.say({ voice: "Polly.Aditi", language: "hi-IN" }, welcomeText);

  // Listen for patient's response using <Record> for Whisper STT
  twiml.record({
    action: "/handle-recording",
    method: "POST",
    maxLength: 10,
    timeout: 3,
    playBeep: true,
  });

  res.type("text/xml");
  res.send(twiml.toString());
}

/**
 * handleRecording
 * Called after patient finishes speaking and Twilio generates audio.
 * Downloads the audio and sends it to OpenAI Whisper.
 */
async function handleRecording(req, res) {
  const recordingUrl = req.body.RecordingUrl;
  const callSid = req.body.CallSid;
    if (process.env.VERBOSE_LOGGING === "true") console.log(`🎤 Patient finished speaking (Call: ${callSid}). Recording URL: ${recordingUrl}`);

    // 3. Check for Call Forwarding (Phase 9 Emergency)
    // This check needs to happen after aiResponse is available, but the user's diff places it here.
    // Assuming aiResponse will be available or this is a placeholder for a future refactor.
    // For now, we'll place it as requested, but note it will cause an error if aiResponse is not defined.
    // The original code already has a shouldTransfer check later, so this might be a duplicate or intended early exit.
    // To make it syntactically correct and functional, we'll move the aiResponse processing up.

  // Initialize twiml here, as it might be used for early exits or default responses.
  const twiml = new VoiceResponse();

  if (!recordingUrl) {
    twiml.say({ voice: "Polly.Aditi", language: "hi-IN" }, "Shorry, I didn't hear you.");
    res.type("text/xml");
    return res.send(twiml.toString());
  }

  try {
    // 1. Download the recording to a temporary file (OS Temp avoids Disk/Nodemon latency)
    const audioFilePath = path.join(os.tmpdir(), `call_${callSid}_${uuidv4()}.mp3`);
    
    if (process.env.VERBOSE_LOGGING === "true") console.log("📥 Downloading audio from Twilio...");
    const response = await axios({
      method: "GET",
      url: `${recordingUrl}.mp3`,
      responseType: "stream",
      auth: {
        username: process.env.TWILIO_ACCOUNT_SID,
        password: process.env.TWILIO_AUTH_TOKEN
      }
    });

    const writer = fs.createWriteStream(audioFilePath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });

    console.log("✅ Audio downloaded to:", audioFilePath);

    // 2 & 3. Process turn with Unified Gemini (STT + Brain)
    const session = aiBrain.getSession(callSid);
    // Limit history to last 3 turns (6 messages) for maximum speed and context relevance
    const recentHistory = session.messages.slice(-6);
    console.log("🧠 Sending audio to Gemini service for STT and AI processing...");
    const aiResponse = await geminiService.processVoiceTurn(audioFilePath, recentHistory, null, session.history);
    console.log("🤖 Gemini service returned AI response:", JSON.stringify(aiResponse, null, 2));
    
    // Store full AI response in session for Phase 7/9 branching
    session.lastAiResponse = aiResponse;

    // --- Phase 9: Emergency Crisis Alert ---
    if (aiResponse.isEmergency) {
      console.log(`🚑 EMERGENCY DETECTED for patient: ${session.appointmentData.name || "Unknown"}`);
      try {
        await alertService.triggerDoctorAlert({
          name: session.appointmentData.name,
          phone: req.body.From,
          problem: session.appointmentData.problem
        });
        console.log("✅ Doctor Alert successfully triggered.");
      } catch (alertErr) {
        console.error("⚠️ Emergency Alert failed (Continuing call):", alertErr.message);
      }
    }
    // ---------------------------------------

    // --- Phase 11: AI Briefing for Doctor Rajani ---
    try {
      summaryService.sendDoctorBriefing({
        name: session.appointmentData.name || "Unknown Patient",
        problem: session.appointmentData.problem,
        status: aiResponse.bookingComplete ? "BOOKED ✅" : "Discussing 💬",
        summary: aiResponse.reply // We use the AI's reply as a proxy for the context
      });
    } catch (briefErr) {
      console.error("⚠️ AI Briefing failed:", briefErr.message);
    }
    // -----------------------------------------------

    // Save AI's response to session memory manually for next turn
    session.messages.push({ role: "user", content: `(Audio: ${audioFilePath})` });
    session.messages.push({ role: "assistant", content: JSON.stringify(aiResponse) });

    // Update session state based on AI analysis
    session.appointmentData = aiResponse.appointmentData || session.appointmentData;
    session.emotion = aiResponse.emotion || "neutral";
    session.language = aiResponse.language || "hinglish";
    session.bookingComplete = aiResponse.bookingComplete || false;

    // 4. Generate AI Voice response (FASTER: Using Twilio Polly directly to avoid MP3 generation latency)
    const replyText = aiResponse.reply || "Aapka booking process ho raha hai. Please wait.";
    twiml.say(
      { voice: "Polly.Aditi", language: "hi-IN" },
      replyText
    );

    // 5. Handle AI routing decisions (transfer vs continue vs complete)
    if (aiResponse.shouldTransfer) {
      console.log("🔀 AI requested CALL TRANSFER");
      
      const transferTarget = aiResponse.isSevereEmergency ? process.env.DOCTOR_PHONE : process.env.RECEPTIONIST_PHONE;
      const transferName = aiResponse.isSevereEmergency ? "Doctor Rajani Swami" : "Clinic Staff";

      console.log(`🚑 Transferring to ${transferName} (${transferTarget})...`);

      twiml.say({ voice: "Polly.Aditi", language: "hi-IN" }, 
        `Main aapki call turant ${transferName} ko transfer kar rahi hoon. Kripya line par bane rahein.`);
      
      twiml.dial(transferTarget);
      
      // End tracking for this turn as call is leaving our automated system
      res.type("text/xml");
      return res.send(twiml.toString());
    } else if (aiResponse.bookingComplete) {
      console.log("✅ Booking Complete. Saving to Google Sheets...");
      // Already handled in session update if needed, but for modularity we 
      // trigger the save call here from the session's brain manager or directly.
      const googleSheets = require("../sheets/googleSheets");
      try {
        await googleSheets.saveAppointment(session.appointmentData);
        console.log("✅ Successfully saved booking via Gemini integration.");
        
        // --- Phase 6: SMS Confirmation ---
        const patientPhone = req.body.From || session.appointmentData.phone;
        console.log(`📱 Triggering SMS Confirmation for ${session.appointmentData.name}...`);
        
        try {
          await smsService.sendBookingConfirmation(patientPhone, session.appointmentData);
          console.log("✅ SMS Confirmation successfully triggered.");
        } catch (smsErr) {
          console.error("⚠️ SMS Confirmation failed (Call continued):", smsErr.message);
        }
        // ---------------------------------

      // --- Phase 7: Calendar Management (Smart Logic) ---
      const aiResponse = session.lastAiResponse; // Assuming we store it in session
      
      if (aiResponse.isCancellation) {
          console.log(`🗑️ Processing CANCELLATION for ${session.appointmentData.name}...`);
          // Logic to remove from calendar/sheet will go here or in a dedicated service
          try {
            await calendarService.deleteEvent(session.appointmentData);
            console.log("✅ Appointment successfully cancelled.");
          } catch (delErr) {
            console.error("⚠️ Cancellation failed:", delErr.message);
          }
      } else {
          // Default: Create/Update Booking
          console.log(`📅 Triggering Calendar Entry for ${session.appointmentData.name}...`);
          try {
            await calendarService.createEvent(session.appointmentData);
            console.log("✅ Calendar event successfully created.");
          } catch (calErr) {
            console.error("⚠️ Calendar entry failed (Call continued):", calErr.message);
          }
      }
      // ---------------------------------

      } catch (err) {
        console.error("❌ Failed to save to Google Sheets:", err.message);
      }
      twiml.hangup();
    } else {
      // Loop back to giving the patient a chance to speak again
      twiml.record({
        action: "/handle-recording",
        method: "POST",
        maxLength: 10,
        timeout: 3,
        playBeep: true,
      });
    }

    // 5. Finalize TwiML
    res.type("text/xml");
    const xml = twiml.toString();
    console.log("📤 Sending TwiML to Twilio:", xml);
    return res.send(xml);

  } catch (error) {
    console.error("❌ CRITICAL Error in handleRecording:", error);
    
    const errorTwiml = new VoiceResponse();
    errorTwiml.say({ voice: "Polly.Aditi", language: "hi-IN" }, "Ek technical problem aayi. Please wait.");
    errorTwiml.hangup();

    res.type("text/xml");
    return res.send(errorTwiml.toString());
  }
}

/**
 * handleCallRecording
 * Called by Twilio after call ends with recording URL.
 * (Full processing in Phase 8)
 */
function handleCallRecording(req, res) {
  console.log("🎙️ Recording available:", req.body.RecordingUrl);
  res.sendStatus(200);
}

/**
 * handleCallStatus
 * Tracks call lifecycle events (ringing, in-progress, completed).
 */
function handleCallStatus(req, res) {
  const callSid = req.body.CallSid;
  const status = req.body.CallStatus;
  
  if (process.env.VERBOSE_LOGGING === "true") console.log(`📊 Call status update for ${callSid}: ${status}`);
  
  // Cleanup memory when call is completed/failed
  if (status === "completed" || status === "failed" || status === "busy" || status === "no-answer" || status === "canceled") {
    aiBrain.endSession(callSid);
  }
  
  res.sendStatus(200);
}

/**
 * handleFollowupGreeting
 * Triggered when a patient picks up an outbound Care-Call.
 */
async function handleFollowupGreeting(req, res) {
  const callSid = req.body.CallSid;
  const name = req.query.name || "Patient";
  console.log(`🏥 Starting CARE-CALL for: ${name} (SID: ${callSid})`);

  aiBrain.initSession(callSid);
  const session = aiBrain.getSession(callSid);
  session.isCareMode = true; // Flag for care mode

  const twiml = new VoiceResponse();
  const introText = `Namaste ${name}! Main Dental Care Clinic se Diya hoon. Doctor Rajani ne mujhe aapka haal poochne ke liye kaha hai kyunki yesterday aapka procedure hua tha. Aap ab kaisa feel kar rahe hain? Any pain or bleeding?`;

  twiml.say({ voice: "Polly.Aditi", language: "hi-IN" }, introText);
  twiml.record({
    action: "/handle-followup-recording",
    method: "POST",
    maxLength: 10,
    timeout: 3,
    playBeep: true,
  });

  res.type("text/xml").send(twiml.toString());
}

/**
 * handleFollowupRecording
 * Processes the patient's voice during a care-call.
 */
async function handleFollowupRecording(req, res) {
  const recordingUrl = req.body.RecordingUrl;
  const callSid = req.body.CallSid;
  const session = aiBrain.getSession(callSid);

  const twiml = new VoiceResponse();

  if (!recordingUrl) {
    twiml.say({ voice: "Polly.Aditi", language: "hi-IN" }, "Shorry, I didn't hear you.");
    twiml.record({ action: "/handle-followup-recording" });
    return res.type("text/xml").send(twiml.toString());
  }

  try {
    // 1. Download & Process with Gemini CARE_PROMPT
    const audioFilePath = path.join(os.tmpdir(), `care_${callSid}.mp3`);
    // ... (Download logic simplified for brevity, reuse logic from handleRecording)
    const response = await axios({
      method: "GET", url: `${recordingUrl}.mp3`, responseType: "stream",
      auth: { username: process.env.TWILIO_ACCOUNT_SID, password: process.env.TWILIO_AUTH_TOKEN }
    });
    const writer = fs.createWriteStream(audioFilePath);
    response.data.pipe(writer);
    await new Promise((resolve, reject) => { writer.on('finish', resolve); writer.on('error', reject); });

    // 2. Process with Gemini Care Mode
    const aiResponse = await geminiService.processVoiceTurn(audioFilePath, session.messages, CARE_PROMPT, session.history);
    console.log("🏥 Care AI Response:", JSON.stringify(aiResponse));

    session.messages.push({ role: "assistant", content: JSON.stringify(aiResponse) });

    // 3. Handle Clinical Flags
    if (aiResponse.isEmergency) {
      console.log("🚑 CARE-CALL EMERGENCY: Alerting Doctor...");
      await alertService.triggerDoctorAlert({
        name: session.appointmentData.name || "Followup Patient",
        phone: req.body.From,
        problem: `Post-Op Issue: ${aiResponse.reply}`
      });
    }

    // 4. Respond to Patient
    twiml.say({ voice: "Polly.Aditi", language: "hi-IN" }, aiResponse.reply);

    if (aiResponse.followupComplete) {
      console.log("✅ Care-call complete. Saving healing records...");
      
      const googleSheets = require("../sheets/googleSheets");
      try {
        await googleSheets.saveHealingStatus({
          name: session.appointmentData.name || "Followup Patient",
          phone: req.body.From,
          status: aiResponse.healingStatus,
          notes: aiResponse.reply
        });
      } catch (sheetErr) {
        console.error("⚠️ Healing save failed:", sheetErr.message);
      }

      twiml.hangup();
    } else {
      twiml.record({ action: "/handle-followup-recording", maxLength: 10 });
    }

    res.type("text/xml").send(twiml.toString());

  } catch (err) {
    console.error("❌ Care Recording Error:", err.message);
    twiml.hangup();
    res.type("text/xml").send(twiml.toString());
  }
}

module.exports = {
  handleIncomingCall,
  handleRecording,
  handleCallRecording,
  handleCallStatus,
  handleFollowupGreeting,
  handleFollowupRecording
};
