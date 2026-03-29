/**
 * ============================================================
 *  adminService.js — Clinic Intelligence Engine
 *
 *  Responsibility:
 *  - Aggregates call data for visual mapping
 *  - Categorizes patient problems (Pain vs. Cleaning)
 *  - Tracks booking success rates
 * ============================================================
 */

"use strict";

const googleSheets = require("../sheets/googleSheets");

// --- Phase 14: Analytics Cache (5-minute TTL) ---
const CACHE_TTL = 5 * 60 * 1000;
let statsCache = {
  data: null,
  lastFetched: 0
};

/**
 * getDashboardStats
 * Fetches data from Sheets and summarizes it for the UI.
 */
async function getDashboardStats() {
  const now = Date.now();
  if (statsCache.data && (now - statsCache.lastFetched < CACHE_TTL)) {
    console.log("⚡ Fetching analytics from clinical cache...");
    return statsCache.data;
  }

  console.log("📊 Aggregating clinical analytics from Google...");
  
  try {
    const rows = await googleSheets.getAppointments();
    if (!rows || rows.length <= 1) {
      return { totalBookings: 0, categories: {}, recent: [] };
    }

    // Skip header row
    const appointments = rows.slice(1);
    
    const stats = {
      totalBookings: appointments.length,
      categories: {
        "Tooth Pain": 0,
        "Cleaning": 0,
        "Checkup": 0,
        "Emergency": 0,
        "Other": 0
      },
      recent: appointments.slice(-5).reverse().map(row => ({
        name: row[0],
        phone: row[1],
        problem: row[2],
        date: row[3],
        time: row[4],
        timestamp: row[5],
        isEmergency: (row[2] || "").toLowerCase().includes("pain") || 
                     (row[2] || "").toLowerCase().includes("bleeding") || 
                     (row[2] || "").toLowerCase().includes("emergency")
      }))
    };

    // Analyze Problems
    appointments.forEach(row => {
      const problem = (row[2] || "").toLowerCase();
      if (problem.includes("pain") || problem.includes("dard")) stats.categories["Tooth Pain"]++;
      else if (problem.includes("clean") || problem.includes("safai")) stats.categories["Cleaning"]++;
      else if (problem.includes("check") || problem.includes("dikha")) stats.categories["Checkup"]++;
      else if (problem.includes("urgent") || problem.includes("emergency")) stats.categories["Emergency"]++;
      else stats.categories["Other"]++;
    });

    statsCache.data = stats;
    statsCache.lastFetched = now;

    return stats;
  } catch (error) {
    console.error("❌ Admin Analytics Error:", error.message);
    throw error;
  }
}

module.exports = {
  getDashboardStats
};
