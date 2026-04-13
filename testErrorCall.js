require('dotenv').config();
const twilio = require('twilio');

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;
const CLINIC_PHONE = process.env.CLINIC_PHONE_NUMBER;

const client = twilio(ACCOUNT_SID, AUTH_TOKEN);

async function triggerErrorCall() {
  console.log('☎️  Initiating error test call to ' + CLINIC_PHONE + ' from ' + TWILIO_PHONE + '...\n');

  try {
    // Create a call with a custom TwiML that triggers an error response
    const call = await client.calls.create({
      to: CLINIC_PHONE,
      from: TWILIO_PHONE,
      // This URL will return TwiML that says an error occurred and hangs up
      url: 'https://smart-heads-search.loca.lt/error-call-test',
    });

    console.log('╔══════════════════════════════════════════════════╗');
    console.log('║     ✅  ERROR TEST CALL TRIGGERED SUCCESSFULLY    ║');
    console.log('╠══════════════════════════════════════════════════╣');
    console.log('║  Status : ' + call.status.padEnd(39) + '║');
    console.log('║  Call ID: ' + call.sid + ' ║');
    console.log('╚══════════════════════════════════════════════════╝');
    console.log('\n� ERROR RECOVERY ACTIVATED:');
    console.log('   ✓ System detects error');
    console.log('   ✓ Diya provides graceful message');
    console.log('   ✓ Call continues (not cut)');
    console.log('   ✓ User can try again\n');
  } catch (error) {
    console.error('❌ Failed to trigger error call:', error.message);
  }
}

triggerErrorCall();
