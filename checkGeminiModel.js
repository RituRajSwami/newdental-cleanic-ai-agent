require('dotenv').config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  try {
    // Note: The SDK doesn't have a direct listModels, we usually just try the common ones
    // or use the older discovery API. But we can just try 'gemini-1.5-flash-latest'
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
    const result = await model.generateContent("test");
    console.log("✅ 'gemini-1.5-flash-latest' works!");
  } catch (err) {
    console.error("❌ 'gemini-1.5-flash-latest' failed:", err.message);
  }
}

listModels();
