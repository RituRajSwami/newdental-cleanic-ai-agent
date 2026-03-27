require('dotenv').config();
const axios = require('axios');

async function listVoices() {
  console.log('--- Listing ElevenLabs Voices ---');
  try {
    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }
    });
    console.log('✅ Voices Found:', response.data.voices.length);
  } catch (err) {
    console.error('❌ Error Listing Voices:', err.response?.data ? JSON.stringify(err.response.data, null, 2) : err.message);
  }
}

listVoices();
