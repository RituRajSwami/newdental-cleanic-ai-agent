/**
 * ============================================================
 *  speechToText.js — Whisper Speech Recognition Service
 *
 *  Converts patient's voice audio into text.
 *  Supports: Hindi, English, Hinglish (mixed)
 *
 *  (Full implementation in Phase 2)
 * ============================================================
 */

"use strict";

const OpenAI = require("openai");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * transcribeAudio
 * Converts an audio file to text using OpenAI Whisper.
 *
 * @param {string} audioFilePath - Path to the audio file (.mp3/.wav)
 * @param {string} language - Language hint: 'hi' for Hindi, 'en' for English
 * @returns {string} Transcribed text
 */
async function transcribeAudio(audioFilePath, language = "hi", retries = 3) {
  console.log(`🎙️ Transcribing audio (Manual Upload): ${audioFilePath}`);

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const form = new FormData();
      form.append("file", fs.createReadStream(audioFilePath));
      form.append("model", "whisper-1");
      form.append("language", language);
      form.append("response_format", "text");

      const response = await axios.post("https://api.openai.com/v1/audio/transcriptions", form, {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
      });

      console.log(`✅ Transcription result: "${response.data}"`);
      return response.data;
    } catch (error) {
      const errorDetail = error.response?.data?.error?.message || error.message;
      console.warn(`⚠️ Whisper attempt ${attempt} failed: ${errorDetail}`);
      
      if (attempt === retries) {
        console.error("❌ Whisper transcription exhausted all retries.");
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
}

/**
 * detectLanguage
 * Detects whether patient is speaking Hindi or English
 * based on transcript content.
 *
 * @param {string} text - Transcribed text
 * @returns {string} 'hindi' | 'english' | 'hinglish'
 */
function detectLanguage(text) {
  if (!text) return "hinglish";

  // Simple Unicode detection (Devanagari range: U+0900–U+097F)
  const hindiChars = (text.match(/[\u0900-\u097F]/g) || []).length;
  const totalChars = text.replace(/\s/g, "").length;

  if (hindiChars === 0) return "english";
  if (hindiChars / totalChars > 0.5) return "hindi";
  return "hinglish";
}

module.exports = {
  transcribeAudio,
  detectLanguage,
};
