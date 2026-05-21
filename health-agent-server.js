const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(express.json());
app.use(express.static('.'));

// Connect to SQLite database
const db = new sqlite3.Database('./vitals.db');

// Test database connection
db.serialize(() => {
    db.run("CREATE TABLE IF NOT EXISTS vitals (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT, sleep_time TEXT, wake_time TEXT, yoga INTEGER, gym INTEGER, bath INTEGER, morning_fast INTEGER, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)", (err) => {
        if (err) {
            console.error('Error creating table:', err);
        } else {
            console.log('Vitals table ready');
        }
    });
});

// API endpoint to get vitals data
app.get('/api/vitals', (req, res) => {
    db.all("SELECT * FROM vitals ORDER BY date DESC", (err, rows) => {
        if (err) {
            console.error('Error fetching vitals:', err);
            res.status(500).json({ error: 'Failed to fetch vitals data' });
        } else {
            res.json(rows);
        }
    });
});

// Serve the health chat interface
app.get('/health-chat', (req, res) => {
    res.sendFile(path.join(__dirname, 'health-chat.html'));
});

// Health chat API endpoint
app.post('/api/health-chat', async (req, res) => {
    const { query } = req.body;
    
    if (!query) {
        return res.status(400).json({ error: 'Query is required' });
    }

    try {
        // Process the natural language query
        const processedQuery = processQuery(query);
        
        // Get data and generate response
        const response = await getHealthDataResponse(processedQuery.type);
        
        res.json({
            success: true,
            query: query,
            type: processedQuery.type,
            response: response.message
        });
    } catch (error) {
        console.error('Error processing health query:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to process your query',
            message: error.message 
        });
    }
});

// Health query processing functions (copied from health-agent.js for server-side use)
function processQuery(query) {
    const lowerQuery = query.toLowerCase();
    const response = {
        type: 'info',
        message: '',
        data: null
    };

    // Sleep-related queries
    if (lowerQuery.includes('sleep') && (lowerQuery.includes('average') || lowerQuery.includes('avg'))) {
        if (lowerQuery.includes('last 7 days') || lowerQuery.includes('week')) {
            response.type = 'sleep_average_week';
            response.message = 'Let me check your average sleep time over the last 7 days.';
            return response;
        } else if (lowerQuery.includes('last 3 days') || lowerQuery.includes('3 days')) {
            response.type = 'sleep_average_3days';
            response.message = 'I\'ll calculate your average sleep for the last 3 days.';
            return response;
        }
    }

    if (lowerQuery.includes('sleep') && lowerQuery.includes('trend')) {
        response.type = 'sleep_trends';
        response.message = 'Looking at your sleep trends...';
        return response;
    }

    // Yoga-related queries
    if (lowerQuery.includes('yoga')) {
        if (lowerQuery.includes('how many times') || lowerQuery.includes('count') || lowerQuery.includes('sessions')) {
            if (lowerQuery.includes('this week') || lowerQuery.includes('week')) {
                response.type = 'yoga_count_week';
                response.message = 'Counting your yoga sessions for this week...';
                return response;
            } else if (lowerQuery.includes('last 7 days') || lowerQuery.includes('last week')) {
                response.type = 'yoga_count_7days';
                response.message = 'Let me check your yoga practice over the last 7 days...';
                return response;
            }
        }
        if (lowerQuery.includes('minutes') || lowerQuery.includes('duration')) {
            response.type = 'yoga_duration';
            response.message = 'Looking at your yoga practice duration...';
            return response;
        }
    }

    // Gym-related queries
    if (lowerQuery.includes('gym') || lowerQuery.includes('workout') || lowerQuery.includes('exercise')) {
        if (lowerQuery.includes('last') || lowerQuery.includes('when did i last')) {
            response.type = 'gym_last_visit';
            response.message = 'Finding your last gym visit...';
            return response;
        }
        if (lowerQuery.includes('how many times') || lowerQuery.includes('count')) {
            if (lowerQuery.includes('this week') || lowerQuery.includes('week')) {
                response.type = 'gym_count_week';
                response.message = 'Counting your gym sessions for this week...';
                return response;
            }
        }
    }

    // Wellness score queries
    if (lowerQuery.includes('wellness score') || lowerQuery.includes('overall score') || lowerQuery.includes('health score')) {
        response.type = 'wellness_score';
        response.message = 'Calculating your overall wellness score...';
        return response;
    }

    // Habit consistency queries
    if (lowerQuery.includes('habit') || lowerQuery.includes('consistency') || lowerQuery.includes('consistent')) {
        response.type = 'habit_consistency';
        response.message = 'Analyzing your habit consistency...';
        return response;
    }

    // General health summary
    if (lowerQuery.includes('summary') || lowerQuery.includes('overview') || lowerQuery.includes('how am i doing')) {
        response.type = 'health_summary';
        response.message = 'Generating your health summary...';
        return response;
    }

    // If no specific pattern matches, offer help
    response.type = 'help';
    response.message = 'I can help you understand your health data! Try asking about sleep averages, yoga sessions, gym visits, or your wellness score.';
    return response;
}

// Data analysis functions
async function getHealthDataResponse(queryType) {
    return new Promise((resolve, reject) => {
        db.all("SELECT * FROM vitals ORDER BY date DESC", (err, rows) => {
            if (err) {
                reject(err);
                return;
            }

            const data = rows;
            
            // Sort data by date
            const sortedData = data.sort((a, b) => new Date(a.date) - new Date(b.date));

            switch (queryType) {
                case 'sleep_average_week':
                    resolve(calculateSleepAverage(sortedData, 7));
                    break;
                
                case 'sleep_average_3days':
                    resolve(calculateSleepAverage(sortedData, 3));
                    break;
                
                case 'sleep_trends':
                    resolve(getSleepTrends(sortedData));
                    break;
                
                case 'yoga_count_week':
                    resolve(getYogaCount(sortedData, 7));
                    break;
                
                case 'yoga_count_7days':
                    resolve(getYogaCount(sortedData, 7));
                    break;
                
                case 'yoga_duration':
                    resolve(getYogaDuration(sortedData));
                    break;
                
                case 'gym_last_visit':
                    resolve(getGymLastVisit(sortedData));
                    break;
                
                case 'gym_count_week':
                    resolve(getGymCount(sortedData, 7));
                    break;
                
                case 'wellness_score':
                    resolve(getWellnessScore(sortedData));
                    break;
                
                case 'habit_consistency':
                    resolve(getHabitConsistency(sortedData));
                    break;
                
                case 'health_summary':
                    resolve(getHealthSummary(sortedData));
                    break;
                
                default:
                    resolve({
                        success: true,
                        message: 'I\'m not sure how to answer that question. Try asking about sleep, yoga, gym, or wellness scores.'
                    });
            }
        });
    });
}

function calculateSleepAverage(data, days) {
    const recentData = data.slice(-days);
    const sleepData = recentData.filter(row => row.sleep_time && row.wake_time);
    
    if (sleepData.length === 0) {
        return {
            success: true,
            message: `I don't have sleep data for the last ${days} days. You haven't recorded your sleep times during this period.`
        };
    }

    const totalSleep = sleepData.reduce((sum, row) => {
        const duration = calculateSleepDuration(row.sleep_time, row.wake_time);
        return sum + (duration || 0);
    }, 0);

    const averageSleep = totalSleep / sleepData.length;
    const daysWithSleep = sleepData.length;
    
    return {
        success: true,
        message: `Your average sleep time over the last ${days} days is ${averageSleep.toFixed(1)} hours. You recorded sleep data for ${daysWithSleep} out of ${days} days. ${averageSleep < 6 ? 'Your sleep duration is below recommended levels. Consider adjusting your bedtime routine.' : averageSleep >= 7 && averageSleep <= 9 ? 'Your sleep duration is within the recommended range!' : 'You\'re getting plenty of sleep - make sure it\'s quality rest.'}`
    };
}

function getSleepTrends(data) {
    const sleepData = data.filter(row => row.sleep_time && row.wake_time);
    
    if (sleepData.length < 2) {
        return {
            success: true,
            message: 'I need more sleep data to show you trends. You\'ve recorded sleep for less than 2 days.'
        };
    }

    const sortedSleep = sleepData.sort((a, b) => new Date(a.date) - new Date(b.date));
    const recentSleep = sortedSleep.slice(-3);
    
    const durations = recentSleep.map(row => calculateSleepDuration(row.sleep_time, row.wake_time));
    const averageRecent = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    
    if (durations.length >= 2) {
        const trend = durations[durations.length - 1] > durations[0] ? 'improving' : 'declining';
        return {
            success: true,
            message: `Your sleep trends are ${trend} over the last 3 days. You averaged ${averageRecent.toFixed(1)} hours of sleep. Your sleep pattern shows ${durations.map(d => `${d.toFixed(1)}h`).join(', ')}. ${averageRecent < 6 ? 'Consider getting more rest for better health.' : 'Good sleep consistency!'}`
        };
    }

    return {
        success: true,
        message: `Your recent sleep pattern shows ${durations.map(d => `${d.toFixed(1)}h`).join(', ')}. Average: ${averageRecent.toFixed(1)} hours. ${averageRecent < 6 ? 'You might want to increase your sleep duration.' : 'Great sleep quality!'}`
    };
}

function getYogaCount(data, days) {
    const recentData = data.slice(-days);
    const yogaDays = recentData.filter(row => row.yoga === 1);
    
    return {
        success: true,
        message: `You practiced yoga ${yogaDays.length} times in the last ${days} days. That's ${((yogaDays.length / days) * 100).toFixed(1)}% consistency this period. ${yogaDays.length >= 5 ? 'Excellent discipline!' : yogaDays.length >= 3 ? 'Good consistency!' : 'Room for improvement to build the habit.'}`
    };
}

function getYogaDuration(data) {
    const yogaDays = data.filter(row => row.yoga === 1);
    
    if (yogaDays.length === 0) {
        return {
            success: true,
            message: 'You haven\'t recorded any yoga sessions yet. Start tracking your yoga practice to see your progress!'
        };
    }

    return {
        success: true,
        message: `You\'ve practiced yoga ${yogaDays.length} times total. Your most recent yoga session was on ${yogaDays[yogaDays.length - 1].date}. Keep up the great work on your mindfulness journey!`
    };
}

function getGymLastVisit(data) {
    const gymDays = data.filter(row => row.gym === 1);
    
    if (gymDays.length === 0) {
        return {
            success: true,
            message: 'You haven\'t visited the gym yet in your recorded data. Start working out to track your fitness progress!'
        };
    }

    const lastGymVisit = gymDays[gymDays.length - 1];
    const daysSinceLast = Math.ceil((new Date() - new Date(lastGymVisit.date)) / (1000 * 60 * 60 * 24));
    
    return {
        success: true,
        message: `Your last gym visit was on ${lastGymVisit.date}. That was ${daysSinceLast} day${daysSinceLast !== 1 ? 's' : ''} ago. ${daysSinceLast <= 3 ? 'Great consistency!' : daysSinceLast <= 7 ? 'Time for another workout!' : 'It\'s been a while since your last session.'}`
    };
}

function getGymCount(data, days) {
    const recentData = data.slice(-days);
    const gymDays = recentData.filter(row => row.gym === 1);
    
    return {
        success: true,
        message: `You went to the gym ${gymDays.length} times in the last ${days} days. That's ${((gymDays.length / days) * 100).toFixed(1)}% gym attendance this period. ${gymDays.length >= 4 ? 'Excellent workout consistency!' : gymDays.length >= 2 ? 'Good start!' : 'Consider increasing your frequency for better results.'}`
    };
}

function getWellnessScore(data) {
    const recentData = data.slice(-7);
    if (recentData.length === 0) {
        return {
            success: true,
            message: 'I don\'t have enough data to calculate your wellness score yet. Start tracking your daily habits to see your progress!'
        };
    }

    let activeDays = 0;
    recentData.forEach(day => {
        if (day.sleep_time && day.yoga === 1) activeDays++;
        else if (day.yoga === 1) activeDays += 0.5;
        else if (day.gym === 1) activeDays += 0.5;
    });

    const score = (activeDays / recentData.length) * 100;
    
    return {
        success: true,
        message: `Your overall wellness score is ${score.toFixed(1)}% over the last ${recentData.length} days. You've had ${activeDays} active days out of ${recentData.length}. ${score >= 80 ? 'Excellent wellness habits!' : score >= 60 ? 'Good progress!' : 'Room for improvement to build better habits.'}`
    };
}

function getHabitConsistency(data) {
    const recentData = data.slice(-7);
    if (recentData.length === 0) {
        return {
            success: true,
            message: 'I need more data to analyze your habit consistency. Start tracking your daily activities to see patterns!'
        };
    }

    const yogaDays = recentData.filter(row => row.yoga === 1).length;
    const gymDays = recentData.filter(row => row.gym === 1).length;
    const sleepDays = recentData.filter(row => row.sleep_time && row.wake_time).length;
    
    const mostConsistent = Math.max(yogaDays, gymDays, sleepDays);
    const consistentHabit = mostConsistent === yogaDays ? 'yoga' : mostConsistent === gymDays ? 'gym' : 'sleep';
    
    return {
        success: true,
        message: `Your most consistent habit is ${consistentHabit} at ${((mostConsistent / 7) * 100).toFixed(1)}% consistency this week. You practiced yoga ${yogaDays} times, went to the gym ${gymDays} times, and tracked sleep for ${sleepDays} days. ${mostConsistent >= 5 ? 'Amazing consistency!' : mostConsistent >= 3 ? 'Good habit building!' : 'Keep working on building consistent routines.'}`
    };
}

function getHealthSummary(data) {
    if (data.length === 0) {
        return {
            success: true,
            message: 'I don\'t have health data to summarize yet. Start tracking your daily activities to see your wellness journey!'
        };
    }

    const yogaDays = data.filter(row => row.yoga === 1).length;
    const gymDays = data.filter(row => row.gym === 1).length;
    const sleepDays = data.filter(row => row.sleep_time && row.wake_time).length;
    
    const recentData = data.slice(-7);
    const recentYoga = recentData.filter(row => row.yoga === 1).length;
    const recentGym = recentData.filter(row => row.gym === 1).length;
    
    return {
        success: true,
        message: `Your health summary: You've tracked ${data.length} days of data total. Most consistent habit: Yoga (${recentYoga}/7 days this week). Gym visits: ${recentGym} times this week. Sleep tracking: ${sleepDays} days. Overall wellness: ${((recentYoga + recentGym) / 14 * 100).toFixed(1)}% activity rate this week. Keep building these healthy habits!`
    };
}

function calculateSleepDuration(sleepTime, wakeTime) {
    if (!sleepTime || !wakeTime) return 0;
    
    const sleep = new Date(`2000-01-01 ${sleepTime}`);
    const wake = new Date(`2000-01-01 ${wakeTime}`);
    
    // Handle overnight sleep
    if (wake < sleep) {
        wake.setDate(wake.getDate() + 1);
    }
    
    const duration = (wake - sleep) / (1000 * 60 * 60); // Convert to hours
    return duration > 0 ? duration : 0;
}

// Start the server
app.listen(PORT, () => {
    console.log(`🤖 Health Monitoring Agent running on http://localhost:${PORT}`);
    console.log(`📊 Chat interface at: http://localhost:${PORT}/health-chat`);
    console.log(`🗄️  Database connected: SQLite`);
});