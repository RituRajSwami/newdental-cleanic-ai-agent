require('dotenv').config();
const axios = require('axios');

async function listGeminiModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

  console.log('--- Listing Available Gemini Models ---');
  try {
    const response = await axios.get(url);
    const models = response.data.models;
    console.log('✅ Found Models:', models.length);
    models.forEach(m => {
      if (m.name.includes('gemini')) {
        console.log(`- ${m.name} (Supports: ${m.supportedGenerationMethods.join(', ')})`);
      }
    });
  } catch (err) {
    console.error('❌ Error Listing Models:', err.response?.data ? JSON.stringify(err.response.data, null, 2) : err.message);
  }
}

listGeminiModels();
