require('dotenv').config();
const axios = require('axios');
const OpenAI = require('openai');

async function testKeys() {
  console.log('--- Testing ElevenLabs Key ---');
  try {
    const elResponse = await axios.get('https://api.elevenlabs.io/v1/user', {
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }
    });
    console.log('✅ ElevenLabs Key for user:', elResponse.data.subscription.tier);
  } catch (err) {
    console.error('❌ ElevenLabs Error:', err.response?.data?.detail || err.message);
  }

  console.log('\n--- Testing OpenAI Key ---');
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  try {
    const models = await openai.models.list();
    console.log('✅ OpenAI Key is valid. Total models found:', models.data.length);
  } catch (err) {
    console.error('❌ OpenAI Error:', err.message);
  }
}

testKeys();
