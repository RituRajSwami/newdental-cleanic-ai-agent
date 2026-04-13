/**
 * ============================================================
 *  textToSpeech.js — ElevenLabs Voice Synthesis Service
 *
 *  Converts AI text responses into natural-sounding
 *  Hindi + English female voice audio.
 *
 *  Target: < 1.5 second response latency
 *  (Full implementation in Phase 4)
 * ============================================================
 */

"use strict";

const axios = require("axios");
const fs = require("fs");
const path = require("path");

const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1/text-to-speech";

/**
 * synthesizeSpeech
 * Converts text to audio using ElevenLabs API.
 * Falls back gracefully if credentials are missing.
 *
 * @param {string} text - Text to convert to speech
 * @param {string} outputPath - Where to save the audio file
 * @returns {string} Path to the generated audio file or null if credentials missing
 */
async function synthesizeSpeech(text, outputPath) {
  console.log(`🔊 Synthesizing speech for: "${text.substring(0, 50)}..."`);

  const voiceId = process.env.ELEVENLABS_VOICE_ID;
  const apiKey = process.env.ELEVENLABS_API_KEY;

  // Check if credentials are missing or are placeholders
  if (!voiceId || voiceId.startsWith("your_") || !apiKey || apiKey.startsWith("your_") || !apiKey.startsWith("sk_")) {
    console.warn("⚠️  ElevenLabs credentials missing. TTS disabled. Using Twilio native speech instead.");
    return null; // Signal to use native Twilio TTS
  }

  try {
    const response = await axios.post(
      `${ELEVENLABS_API_URL}/${voiceId}`,
      {
        text: text,
        model_id: "eleven_multilingual_v2", // Supports Hindi + English
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.5,
          use_speaker_boost: true,
        },
      },
      {
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        responseType: "arraybuffer",
        timeout: 10000,
      }
    );

    fs.writeFileSync(outputPath, response.data);
    console.log(`✅ Audio saved to: ${outputPath}`);
    return outputPath;
  } catch (error) {
    console.error("❌ ElevenLabs TTS error:", error.message);
    console.warn("⚠️  Falling back to Twilio native speech synthesis.");
    return null; // Use Twilio fallback
  }
}

/**
 * getVoiceUrl
 * Returns the publicly accessible URL for an audio file
 * so Twilio can stream it to the caller.
 *
 * @param {string} fileName - Audio file name
 * @returns {string} Public URL
 */
function getVoiceUrl(fileName) {
  return `/audio/${fileName}`;
}

module.exports = {
  synthesizeSpeech,
  getVoiceUrl,
};
