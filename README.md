# 🦷 Dental Care Clinic — AI Voice Receptionist

An AI-powered calling agent that automatically answers patient calls, books appointments in Hindi + English, and saves data to Google Sheets in real time.

---

## 🏗️ System Architecture

```
Patient Call (+91 9217067013)
         │
         ▼
    ┌─────────────┐
    │   Twilio    │  ← Phone infrastructure
    └──────┬──────┘
           │
           ▼
    ┌─────────────┐
    │  Express.js │  ← Node.js server (server.js)
    └──────┬──────┘
           │
    ┌──────┴────────────────────────────────╗
    │                                       │
    ▼                                       ▼
┌─────────┐                        ┌─────────────┐
│ Whisper │ (Speech → Text)        │  GPT-4o     │ (AI Brain)
└────┬────┘                        └──────┬──────┘
     └───────────────────┬─────────────────┘
                         │
              ┌──────────┴──────────┐
              │                     │
              ▼                     ▼
       ┌────────────┐      ┌──────────────┐
       │ ElevenLabs │      │ Google Sheets│
       │ (Voice)    │      │ (Storage)    │
       └────────────┘      └──────────────┘
```

---

## ⚙️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Phone | Twilio |
| Speech-to-Text | OpenAI Whisper |
| AI Brain | GPT-4o |
| Text-to-Speech | ElevenLabs (Hindi + English) |
| Appointment Storage | Google Sheets API |
| Backend | Node.js + Express |

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables
```bash
cp .env.example .env
# Fill in your API keys
```

### 3. Start the server
```bash
npm start
```

### 4. Expose locally (for development)
```bash
ngrok http 3000
```

---

## 📁 Project Structure

```
dental-ai-calling-agent/
│
├── server.js                    ← Main entry point
├── services/
│     ├── callHandler.js         ← Twilio webhook orchestrator
│     ├── aiBrain.js             ← GPT-4o conversation engine
│     ├── speechToText.js        ← Whisper transcription
│     ├── textToSpeech.js        ← ElevenLabs voice synthesis
│     └── appointmentService.js  ← Booking & validation logic
│
├── sheets/
│     └── googleSheets.js        ← Real-time appointment storage
│
├── recordings/                  ← Call audio files
├── logs/                        ← Conversation transcripts
├── prompts/
│     └── conversationPrompt.txt ← Diya's AI personality & rules
│
├── .env                         ← Secret keys (never commit!)
├── .gitignore
├── package.json
└── README.md
```

---

## 🔑 Required API Keys

| Service | Purpose | Get It |
|---------|---------|--------|
| Twilio | Phone calls | [twilio.com](https://twilio.com) |
| OpenAI | GPT-4o + Whisper | [platform.openai.com](https://platform.openai.com) |
| ElevenLabs | Hindi+English voice | [elevenlabs.io](https://elevenlabs.io) |
| Google Cloud | Sheets API | [console.cloud.google.com](https://console.cloud.google.com) |

---

## 🧪 Testing

```bash
# Test server health
curl http://localhost:3000/

# Simulate incoming call (via Twilio test credentials)
npm run test:call
```

---

## 🔒 Security

- All secrets stored in `.env` only
- `.gitignore` prevents accidental commits
- Production uses HTTPS (SSL)
- Call recordings stored securely

---

## 📞 Clinic Details

- **Name:** Dental Care Clinic
- **Phone:** +91 9217067013
- **Hours:** Monday–Saturday, 9:00 AM – 8:00 PM
- **AI Agent:** Diya (Hindi + English female voice)
