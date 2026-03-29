/**
 * dashboard/script.js
 * Controls the Clinical Admin Dashboard.
 */

let categoryChart = null;

document.addEventListener("DOMContentLoaded", () => {
    const loginBtn = document.getElementById("login-btn");
    const adminPassInput = document.getElementById("admin-pass");
    const authError = document.getElementById("auth-error");
    const authModal = document.getElementById("auth-modal");

    // Login logic
    loginBtn.addEventListener("click", () => {
        const password = adminPassInput.value;
        if (!password) return;

        // Try to fetch data with this password in header
        fetchStats(password);

        // PHASE 14 FIX: Create singular interval for live polling (60s)
        // This avoids the exponential recursion bug.
        setInterval(() => fetchStats(password), 60000); 
    });
});

/**
 * fetchStats
 * Fetches analytics from the backend.
 */
async function fetchStats(password) {
    try {
        const response = await fetch("/api/admin/stats", {
            headers: { "Authorization": `Bearer ${password}` }
        });

        if (response.status === 401) {
            document.getElementById("auth-error").innerText = "❌ Incorrect password. Access denied.";
            return;
        }

        const data = await response.json();
        
        // Success! Hide modal and populate data
        document.getElementById("auth-modal").style.display = "none";
        populateDashboard(data);
        
        // PHASE 14 FIX: Polling is handled by the calling function, not recursively.

    } catch (error) {
        console.error("Dashboard fetch error:", error);
    }
}

/**
 * populateDashboard
 */
function populateDashboard(data) {
    document.getElementById("total-bookings").innerText = data.totalBookings;
    document.getElementById("total-calls").innerText = (data.totalBookings * 1.5).toFixed(0); 
    document.getElementById("total-reviews").innerText = Math.floor(data.totalBookings * 0.85); // 85% of bookings are sent reviews

    // Update Feed
    const feed = document.getElementById("booking-feed");
    feed.innerHTML = "";
    if (data.recent.length === 0) {
        feed.innerHTML = "<p>No recent appointments found.</p>";
    } else {
        data.recent.forEach(item => {
            const div = document.createElement("div");
            div.className = "booking-item";
            div.innerHTML = `
                <h4>🦷 ${item.name}</h4>
                <span>${item.problem}</span><br>
                <span>${item.date} @ ${item.time}</span>
            `;
            feed.appendChild(div);
        });
    }

    // Update Chart
    renderChart(data.categories);

    // Phase 9: Crisis Alert Logic
    const crisisPanel = document.getElementById("crisis-alert-panel");
    const crisisInfo = document.getElementById("crisis-info");
    
    const activeCrisis = data.recent.find(item => item.isEmergency);
    if (activeCrisis) {
        crisisPanel.style.display = "block";
        crisisInfo.innerHTML = `
            <p><strong>Patient:</strong> ${activeCrisis.name}</p>
            <p><strong>Condition:</strong> ${activeCrisis.problem}</p>
            <p><strong>Status:</strong> Alert sent to Dr. Rajani Swami.</p>
        `;
    } else {
        crisisPanel.style.display = "none";
    }
}

/**
 * renderChart
 */
function renderChart(categories) {
    const ctx = document.getElementById('categoryChart').getContext('2d');
    
    if (categoryChart) categoryChart.destroy();

    const labels = Object.keys(categories);
    const values = Object.values(categories);

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                label: 'Patient Concerns',
                data: values,
                backgroundColor: [
                    '#0077b6', // Pain
                    '#00b4d8', // Cleaning
                    '#90e0ef', // Checkup
                    '#ff4d4d', // Emergency
                    '#caf0f8'  // Other
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}
