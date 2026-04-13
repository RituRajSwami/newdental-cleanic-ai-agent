require('dotenv').config();
const axios = require('axios');

async function testAudioProcessing() {
  console.log('\n🧪 Testing Audio Processing Flow (Fallback Mode)\n');

  try {
    // Simulate an incoming recording webhook
    const response = await axios.post('http://localhost:3000/handle-recording', {
      CallSid: 'TEST-FALLBACK-001',
      RecordingUrl: 'https://api.twilio.com/2010-04-01/Accounts/test/Recordings/test.wav',
      From: '+918279259865',
    }, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    console.log('✅ Response received:');
    console.log(response.data);
    console.log('\n✓ Fallback mode test completed successfully!\n');
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testAudioProcessing();
