/**
 * ============================================================
 *  geminiService.js — Unified Hearing & Thinking Engine
 *
 *  Uses Google Gemini 1.5 Flash to:
 *  1. Process incoming audio files directly (STT)
 *  2. Analyze patient intent & maintain conversation (Brain)
 *  3. Generate structured JSON responses
 * ============================================================
 */

"use strict";

const { GoogleGenerativeAI } = require("@google/generative-ai");
const { GoogleAIFileManager } = require("@google/generative-ai/server");
const fs = require("fs");
const path = require("path");

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const fileManager = new GoogleAIFileManager(process.env.GEMINI_API_KEY);

// Load the Master Prompts
const SYSTEM_PROMPT = fs.readFileSync(path.join(__dirname, "../prompts/conversationPrompt.txt"), "utf8");

/**
 * processVoiceTurn
 * The master function. Takes an audio file and history, 
 * returns the next AI response object.
 * 
 * @param {string} audioPath - Path to the recorded .mp3
 * @param {Array} history - Previous messages [{role, content}]
 * @param {string} customSystemPrompt - (Optional) Overrides the default prompt
 * @param {string} patientHistory - (Optional) Clinical context from past visits
 * @returns {Object} JSON response { reply, emotion, appointmentData, ... }
 */
async function processVoiceTurn(audioPath, history = [], customSystemPrompt = null, patientHistory = null) {
  console.log(`♊ Gemini processing turn for: ${path.basename(audioPath)}`);
  
  const activePrompt = customSystemPrompt || SYSTEM_PROMPT;

  try {
    // 1. Upload audio file to Gemini
    const uploadResult = await fileManager.uploadFile(audioPath, {
      mimeType: "audio/mpeg",
      displayName: "Patient Voice",
    });

    console.log(`📥 Audio uploaded to Gemini: ${uploadResult.file.uri}`);

    // 2. Initialize Gemini Flash
    const model = genAI.getGenerativeModel({
      model: "gemini-flash-latest",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    // 3. Construct the prompt
    // Limit history to last 6 turns to keep prompt small and fast
    const recentHistory = history.slice(-6);

    const promptParts = [
      { text: `SYSTEM_PROMPT: ${activePrompt}` },
    ];

    if (patientHistory) {
      promptParts.push({ text: `PATIENT_HISTORY: ${patientHistory}` });
    }

    const formattedHistory = recentHistory.map(m => {
      // If content is JSON (from previous assistant turns), extract only the "reply"
      let content = m.content;
      if (m.role === "assistant" && content.startsWith("{")) {
        try {
          content = JSON.parse(content).reply;
        } catch (e) { /* ignore */ }
      }
      return { text: `${m.role.toUpperCase()}: ${content}` };
    });

    promptParts.push(...formattedHistory);
    promptParts.push({ text: "Listen to the patient audio above and respond. Output JSON only." });
    
    // Add audio file data
    promptParts.splice(promptParts.length - 1, 0, {
      fileData: {
        mimeType: uploadResult.file.mimeType,
        fileUri: uploadResult.file.uri,
      },
    });

    // 4. Generate Content
    console.log("🧠 Sending prompt to Gemini Flash...");
    const result = await model.generateContent(promptParts);
    let responseText = result.response.text();

    console.log("🤖 Gemini Response Raw:", responseText);

    // Clean up responseText (remove markdown markers like ```json ... ```)
    responseText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();

    return JSON.parse(responseText);

  } catch (error) {
    console.error("❌ Gemini Service Error:", error.message);
    return {
      reply: "Main samajh nahi paayi, kya aap wapas bolenge? Can you please repeat?",
      emotion: "neutral",
      shouldTransfer: false,
      appointmentData: null,
      bookingComplete: false
    };
  }
}

module.exports = {
  processVoiceTurn
};
