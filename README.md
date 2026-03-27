# 🦷 Dental Clinic AI Agent — "Diya"

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-ISC-green)

**Diya** is a clinical-grade AI Voice Receptionist designed for modern dental practices. Built with **Gemini 1.5 Flash**, she handles patient scheduling, emergency triage, and post-surgical care with human-like empathy in **Hinglish**.

---

## 🚀 Clinical Features (Phases 1-13)
- **🎙️ Real-time Voice AI**: Bilingual (Hindi/English) conversation with low-latency.
- **📅 Smart Scheduling**: Syncs directly with Google Calendar and Sheets.
- **🚑 Crisis Watch**: Detects dental emergencies and alerts the doctor instantly.
- **🏥 Care Watch**: Automates post-surgical follow-up calls to patients.
- **⭐ Growth Engine**: Automatically requests Google Reviews after successful visits.
- **📊 Admin Dashboard**: Real-time clinical analytics and patient history (EHR).

---

## 🛠️ Production Setup (Phase 14)

### 1. Environment Variables
Create a `.env` file with the following credentials:
```env
# Twilio
TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE_NUMBER=your_number

# Gemini
GEMINI_API_KEY=your_key

# Google Clinic
GOOGLE_SHEETS_SPREADSHEET_ID=your_id
CALENDAR_ID=your_email

# Clinic Rules
DOCTOR_NAME="rajani swami"
DOCTOR_PHONE="+917413977291"
ADMIN_PASSWORD=SWAMIsaran
```

### 2. Cloud Deployment (Render/Railway)
1. **GitHub Sync**: Push this repository to your official GitHub account.
2. **Launch Server**: Connect the repo to [Render](https://render.com) or [Railway](https://railway.app).
3. **Set Environment**: Add all `.env` variables to the Cloud Provider's Dashboard.
4. **Twilio Webhook**: Point your Twilio Phone Number's **Incoming Call Webhook** to:
   `https://your-cloud-app.onrender.com/incoming-call`

---

## 🤝 Contributing
This project is open-sourced to help dental clinics globally automate their front-desk operations.

**Designed for:** Dr. Rajani Swami's Dental Care Clinic.
**Lead AI Architect:** Antigravity AI.
