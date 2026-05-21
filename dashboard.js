// Dashboard Navigation and Interaction Logic

// Global variable for sleep chart
let sleepChart = null;
let isSpeaking = false;
let speechSynthesis = window.speechSynthesis;

// Initialize dashboard on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
    loadDashboardData();
    initializeSleepChart();
    setupAudioControls();
});

// Initialize dashboard with default state
function initializeDashboard() {
    // Set up navigation click handlers
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const section = this.getAttribute('onclick').match(/'([^']+)'/)[1];
            showSection(section);
            
            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// Setup audio controls
function setupAudioControls() {
    // Check if speech synthesis is supported
    if (!('speechSynthesis' in window)) {
        const audioBtn = document.getElementById('audioBtn');
        if (audioBtn) {
            audioBtn.textContent = '🔇 Audio Not Supported';
            audioBtn.disabled = true;
            audioBtn.style.background = '#ccc';
            audioBtn.style.cursor = 'not-allowed';
        }
    }
}

// Generate audio summary text
function generateAudioSummary() {
    const currentAvg = document.getElementById('current3DayAvg').textContent;
    const previousAvg = document.getElementById('previous3DayAvg').textContent;
    const trend = document.getElementById('sleepTrend').textContent;
    const analysis = document.getElementById('sleepAnalysis').textContent;
    
    // Get other dashboard metrics
    const overallScore = document.querySelector('#overview-section .card-icon.overview').closest('.summary-card').querySelector('.card-value').textContent;
    const gymDays = document.querySelector('#overview-section .card-icon.gym').closest('.summary-card').querySelector('.card-value').textContent;
    const yogaDays = document.querySelector('#overview-section .card-icon.yoga').closest('.summary-card').querySelector('.card-value').textContent;
    
    let summary = `Your Daily Vitals Summary for today. `;
    
    // Overall wellness
    summary += `Your overall wellness score is ${overallScore}. `;
    
    // Sleep analysis
    summary += `For sleep, your current three-day average is ${currentAvg} hours. `;
    if (previousAvg !== '--' && trend !== '--' && trend !== 'Not enough data') {
        summary += `The previous three-day average was ${previousAvg} hours, showing your sleep trend is ${trend.toLowerCase()}. `;
    }
    if (analysis !== 'Loading...' && analysis !== 'Insufficient data for analysis. Track sleep for more days.') {
        summary += `${analysis}`;
    }
    
    // Gym activity
    summary += `Regarding your gym activity, you've completed ${gymDays} sessions this week. `;
    
    // Yoga practice
    summary += `For yoga, you've practiced ${yogaDays} times this week. `;
    
    // Encouragement
    summary += `Keep up the great work on your wellness journey. `;
    
    return summary;
}

// Play audio summary
function playAudioSummary() {
    const audioBtn = document.getElementById('audioBtn');
    
    if (!('speechSynthesis' in window)) {
        alert('Speech synthesis is not supported in your browser.');
        return;
    }
    
    if (isSpeaking) {
        // Stop speaking
        speechSynthesis.cancel();
        audioBtn.textContent = '🔊 Play Audio Summary';
        audioBtn.classList.remove('speaking');
        isSpeaking = false;
        return;
    }
    
    // Start speaking
    const summary = generateAudioSummary();
    const utterance = new SpeechSynthesisUtterance(summary);
    
    // Configure speech
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    
    // Update UI
    audioBtn.textContent = '🔇 Stop Audio';
    audioBtn.classList.add('speaking');
    isSpeaking = true;
    
    // Handle speech events
    utterance.onend = function() {
        audioBtn.textContent = '🔊 Play Audio Summary';
        audioBtn.classList.remove('speaking');
        isSpeaking = false;
    };
    
    utterance.onerror = function(event) {
        console.error('Speech synthesis error:', event);
        audioBtn.textContent = '🔊 Play Audio Summary';
        audioBtn.classList.remove('speaking');
        isSpeaking = false;
    };
    
    // Start speaking
    speechSynthesis.speak(utterance);
}

// Initialize sleep chart
function initializeSleepChart() {
    const ctx = document.getElementById('sleepTrendChart');
    if (!ctx) return;

    sleepChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: '3-Day Average Sleep (hours)',
                data: [],
                backgroundColor: 'rgba(102, 126, 234, 0.8)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 2,
                borderRadius: 8,
                borderSkipped: false,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: 'white',
                    bodyColor: 'white',
                    borderColor: 'rgba(102, 126, 234, 1)',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            return `Sleep: ${context.parsed.y.toFixed(1)} hours`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 12,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    ticks: {
                        callback: function(value) {
                            return value + 'h';
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            },
            animation: {
                duration: 1000,
                easing: 'easeInOutQuart'
            }
        }
    });
}

// Update sleep chart with data
function updateSleepChart(data) {
    if (!sleepChart) return;

    // Calculate 3-day averages
    const threeDayAverages = calculateThreeDaySleepAverages(data);
    
    // Update chart data
    sleepChart.data.labels = threeDayAverages.labels;
    sleepChart.data.datasets[0].data = threeDayAverages.averages;
    sleepChart.update();

    // Update insight cards
    updateSleepInsights(threeDayAverages);
}

// Calculate rolling 3-day sleep averages
function calculateThreeDaySleepAverages(data) {
    const sortedData = data.sort((a, b) => new Date(a.date) - new Date(b.date));
    const sleepData = sortedData.filter(row => row.sleep_time && row.wake_time);
    
    const averages = [];
    const labels = [];
    
    // Group data by 3-day periods and calculate averages
    for (let i = 0; i < sleepData.length; i += 3) {
        const period = sleepData.slice(i, i + 3);
        const periodDates = period.map(row => row.date);
        const periodLabels = periodDates.map(date => {
            const d = new Date(date);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        // Calculate average for this 3-day period
        const totalSleep = period.reduce((sum, row) => {
            const duration = calculateSleepDuration(row.sleep_time, row.wake_time);
            return sum + (duration || 0);
        }, 0);
        
        const avgSleep = totalSleep / period.length;
        
        averages.push(avgSleep);
        
        // Create label for the period
        if (period.length === 3) {
            labels.push(`${periodLabels[0]}-${periodLabels[2]}`);
        } else {
            labels.push(`Partial: ${periodLabels.join(', ')}`);
        }
    }
    
    return { labels, averages };
}

// Update sleep insight cards
function updateSleepInsights(threeDayAverages) {
    const currentAvg = threeDayAverages.averages[threeDayAverages.averages.length - 1];
    const previousAvg = threeDayAverages.averages.length > 1 ? 
        threeDayAverages.averages[threeDayAverages.averages.length - 2] : null;
    
    // Update current 3-day average
    const current3DayAvg = document.getElementById('current3DayAvg');
    if (current3DayAvg) {
        current3DayAvg.textContent = currentAvg ? currentAvg.toFixed(1) : '--';
    }
    
    // Update previous 3-day average
    const previous3DayAvg = document.getElementById('previous3DayAvg');
    if (previous3DayAvg) {
        previous3DayAvg.textContent = previousAvg ? previousAvg.toFixed(1) : '--';
    }
    
    // Update trend
    const sleepTrend = document.getElementById('sleepTrend');
    if (sleepTrend && previousAvg !== null) {
        const difference = currentAvg - previousAvg;
        if (Math.abs(difference) < 0.1) {
            sleepTrend.textContent = 'Stable';
            sleepTrend.style.color = '#666';
        } else if (difference > 0) {
            sleepTrend.textContent = '↑ Improving';
            sleepTrend.style.color = '#26de81';
        } else {
            sleepTrend.textContent = '↓ Declining';
            sleepTrend.style.color = '#ff6b6b';
        }
    } else {
        sleepTrend.textContent = 'Not enough data';
        sleepTrend.style.color = '#666';
    }
    
    // Update analysis
    const sleepAnalysis = document.getElementById('sleepAnalysis');
    if (sleepAnalysis) {
        let analysis = '';
        if (currentAvg && currentAvg < 6) {
            analysis = 'Sleep duration below recommended levels. Consider earlier bedtime.';
        } else if (currentAvg && currentAvg >= 7 && currentAvg <= 9) {
            analysis = 'Good sleep duration within recommended range. Maintain consistency.';
        } else if (currentAvg && currentAvg > 9) {
            analysis = 'Long sleep duration may indicate fatigue or oversleeping.';
        } else {
            analysis = 'Insufficient data for analysis. Track sleep for more days.';
        }
        
        if (previousAvg !== null && Math.abs(currentAvg - previousAvg) > 0.5) {
            analysis += ` Significant change from previous period (${previousAvg.toFixed(1)}h).`;
        }
        
        sleepAnalysis.textContent = analysis;
    }
}

// Show specific section and hide others
function showSection(sectionName) {
    // Hide all sections
    const allSections = document.querySelectorAll('.content-section, .detail-section');
    allSections.forEach(section => {
        section.classList.remove('active');
        section.style.display = 'none';
    });

    // Show the requested section
    const targetSection = document.getElementById(sectionName + '-section');
    if (targetSection) {
        targetSection.classList.add('active');
        targetSection.style.display = 'block';
        
        // Add smooth scroll to top
        targetSection.scrollIntoView({ behavior: 'smooth' });
    }

    // Update active nav state
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('onclick').includes(sectionName)) {
            item.classList.add('active');
        }
    });
}

// Load dashboard data from the API
function loadDashboardData() {
    // Fetch current data from the daily vitals API
    fetch('/api/vitals')
        .then(response => response.json())
        .then(data => {
            if (data && !data.error) {
                updateDashboardWithRealData(data);
                updateSleepChart(data);
            }
        })
        .catch(error => {
            console.log('Could not fetch real data, using mock data:', error);
            // Use mock data as fallback
            updateDashboardWithMockData();
        });
}

// Update dashboard with real data
function updateDashboardWithRealData(data) {
    // Process data to calculate metrics
    const recentData = getLast7Days(data);
    
    // Calculate metrics
    const sleepAvg = calculateAverageSleep(recentData);
    const gymDays = countGymDays(recentData);
    const yogaDays = countYogaDays(recentData);
    const activityRate = calculateActivityRate(recentData);
    
    // Update sleep card
    updateSleepCard(sleepAvg);
    
    // Update gym card
    updateGymCard(gymDays);
    
    // Update yoga card
    updateYogaCard(yogaDays);
    
    // Update overview card
    updateOverviewCard(activityRate);
}

// Update sleep card with real data
function updateSleepCard(avgSleep) {
    const sleepCard = document.querySelector('#overview-section .card-icon.sleep').closest('.summary-card');
    if (sleepCard) {
        const sleepValue = sleepCard.querySelector('.card-value');
        if (sleepValue) {
            sleepValue.textContent = avgSleep.toFixed(1) + 'h';
        }
        
        const progressFill = sleepCard.querySelector('.progress-fill.sleep');
        if (progressFill) {
            const percentage = Math.min((avgSleep / 8) * 100, 100); // Assuming 8h is target
            progressFill.style.width = percentage + '%';
        }
    }
}

// Update gym card with real data
function updateGymCard(gymDays) {
    const gymCard = document.querySelector('#overview-section .card-icon.gym').closest('.summary-card');
    if (gymCard) {
        const gymValue = gymCard.querySelector('.card-value');
        if (gymValue) {
            gymValue.textContent = gymDays + '/7';
        }
        
        const progressFill = gymCard.querySelector('.progress-fill.gym');
        if (progressFill) {
            const percentage = (gymDays / 7) * 100;
            progressFill.style.width = percentage + '%';
        }
        
        const cardDetails = gymCard.querySelector('.card-details');
        if (cardDetails) {
            cardDetails.innerHTML = `Room for improvement. Target: 3-4 sessions per week for better results.`;
        }
    }
}

// Update yoga card with real data
function updateYogaCard(yogaDays) {
    const yogaCard = document.querySelector('#overview-section .card-icon.yoga').closest('.summary-card');
    if (yogaCard) {
        const yogaValue = yogaCard.querySelector('.card-value');
        if (yogaValue) {
            yogaValue.textContent = yogaDays + '/7';
        }
        
        const progressFill = yogaCard.querySelector('.progress-fill.yoga');
        if (progressFill) {
            const percentage = (yogaDays / 7) * 100;
            progressFill.style.width = percentage + '%';
        }
        
        const cardDetails = yogaCard.querySelector('.card-details');
        if (cardDetails) {
            cardDetails.innerHTML = `Excellent discipline! Consistent practice ${yogaDays} days this week.`;
        }
    }
}

// Update overview card with real data
function updateOverviewCard(activityRate) {
    const overviewCard = document.querySelector('#overview-section .card-icon.overview').closest('.summary-card');
    if (overviewCard) {
        const overviewValue = overviewCard.querySelector('.card-value');
        if (overviewValue) {
            overviewValue.textContent = activityRate.toFixed(1) + '%';
        }
        
        const progressFill = overviewCard.querySelector('.progress-fill.overview');
        if (progressFill) {
            progressFill.style.width = activityRate + '%';
        }
        
        const cardDetails = overviewCard.querySelector('.card-details');
        if (cardDetails) {
            const activeDays = Math.floor((activityRate / 100) * 7);
            cardDetails.innerHTML = `Great consistency! You're tracking ${activeDays} out of 7 days with at least one wellness activity.`;
        }
    }
}

// Get last 7 days of data
function getLast7Days(data) {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    return data.filter(row => new Date(row.date) >= sevenDaysAgo);
}

// Calculate average sleep duration
function calculateAverageSleep(data) {
    const sleepData = data.filter(row => row.sleep_time && row.wake_time);
    
    if (sleepData.length === 0) return 6.5; // Default fallback
    
    const totalSleep = sleepData.reduce((sum, row) => {
        const duration = calculateSleepDuration(row.sleep_time, row.wake_time);
        return sum + (duration || 0);
    }, 0);
    
    return totalSleep / sleepData.length;
}

// Calculate sleep duration from times
function calculateSleepDuration(sleepTime, wakeTime) {
    if (!sleepTime || !wakeTime) return null;
    
    const [sleepHours, sleepMinutes] = sleepTime.split(':').map(Number);
    const [wakeHours, wakeMinutes] = wakeTime.split(':').map(Number);
    
    let sleepMinutesTotal = sleepHours * 60 + sleepMinutes;
    let wakeMinutesTotal = wakeHours * 60 + wakeMinutes;
    
    // Handle next day wake times
    if (wakeMinutesTotal <= sleepMinutesTotal) {
        wakeMinutesTotal += 24 * 60;
    }
    
    const durationMinutes = wakeMinutesTotal - sleepMinutesTotal;
    return durationMinutes / 60; // Return hours
}

// Count gym days
function countGymDays(data) {
    return data.filter(row => row.gym === 1).length;
}

// Count yoga days
function countYogaDays(data) {
    return data.filter(row => row.yoga === 1).length;
}

// Calculate activity rate
function calculateActivityRate(data) {
    const activeDays = data.filter(row => 
        row.gym === 1 || row.yoga === 1 || row.bath === 1 || row.morning_fast === 1
    ).length;
    
    return (activeDays / 7) * 100;
}

// Update dashboard with mock data (fallback)
function updateDashboardWithMockData() {
    console.log('Using mock data for demonstration');
    
    // Mock data represents the analysis we did earlier
    const mockData = {
        sleepAvg: 6.6,
        gymDays: 2,
        yogaDays: 5,
        activityRate: 85.7
    };
    
    // Update all cards with mock data
    updateSleepCard(mockData.sleepAvg);
    updateGymCard(mockData.gymDays);
    updateYogaCard(mockData.yogaDays);
    updateOverviewCard(mockData.activityRate);
}

// Auto-refresh dashboard data every 5 minutes
setInterval(loadDashboardData, 5 * 60 * 1000);

// Add smooth scrolling for better UX
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Add keyboard navigation
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        showSection('overview');
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        document.querySelector('.nav-item').classList.add('active');
    }
});

// Add card hover effects
document.querySelectorAll('.summary-card').forEach(card => {
    card.addEventListener('mouseenter', function() {
        this.style.transform = 'translateY(-5px) scale(1.02)';
    });
    
    card.addEventListener('mouseleave', function() {
        this.style.transform = 'translateY(0) scale(1)';
    });
});