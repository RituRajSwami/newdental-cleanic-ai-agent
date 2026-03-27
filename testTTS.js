require('dotenv').config();
const axios = require('axios');
const fs = require('fs');

async function testTTS() {
  console.log('--- Testing ElevenLabs TTS ---');
  try {
    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}`,
      { text: "Hello, this is a test." },
      {
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        responseType: "arraybuffer",
      }
    );
    fs.writeFileSync('test.mp3', response.data);
    console.log('✅ Synthesis Successful! test.mp3 created.');
  } catch (err) {
    console.error('❌ Synthesis Error:', err.response?.data ? JSON.stringify(err.response.data, null, 2) : err.message);
  }
}

testTTS();
