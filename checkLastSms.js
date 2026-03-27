/**
 * checkLastSms.js
 * Lists the latest 5 SMS logs to find why the confirmation failed.
 */
require('dotenv').config();
const twilio = require('twilio');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

client.messages.list({ limit: 5 })
  .then(messages => {
    console.log("📊 LATEST 5 SMS LOGS:");
    console.log("--------------------");
    messages.forEach(m => {
      console.log(`SID    : ${m.sid}`);
      console.log(`To     : ${m.to}`);
      console.log(`Status : ${m.status}`);
      console.log(`Error  : ${m.errorMessage || "None"}`);
      console.log(`Body   : ${m.body.substring(0, 30)}...`);
      console.log("--------------------");
    });
  })
  .catch(err => console.error("❌ Failed to list messages:", err.message));
