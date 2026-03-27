/**
 * checkSmsStatus.js
 * Tool to verify the delivery status of a Twilio SMS.
 */
require('dotenv').config();
const twilio = require('twilio');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const sid = "SM0b64d60d36746401614742a03e680a6b"; // From your logs

client.messages(sid).fetch()
  .then(message => {
    console.log("📊 SMS Status Record:");
    console.log("--------------------");
    console.log(`To      : ${message.to}`);
    console.log(`From    : ${message.from}`);
    console.log(`Status  : ${message.status}`);
    console.log(`Error   : ${message.errorMessage || "None"}`);
    console.log(`ErrorCode: ${message.errorCode || "None"}`);
    console.log(`Body    : ${message.body}`);
  })
  .catch(err => console.error("❌ Link failed:", err.message));
