const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./vitals.db');

// Function to calculate sleep duration from sleep and wake times
function calculateSleepDuration(sleepTime, wakeTime) {
    if (!sleepTime || !wakeTime) return null;
    
    const [sleepHours, sleepMinutes] = sleepTime.split(':').map(Number);
    const [wakeHours, wakeMinutes] = wakeTime.split(':').map(Number);
    
    let sleepMinutesTotal = sleepHours * 60 + sleepMinutes;
    let wakeMinutesTotal = wakeHours * 60 + wakeMinutes;
    
    // Handle next day wake times
    if (wakeMinutesTotal <= sleepMinutesTotal) {
        wakeMinutesTotal += 24 * 60; // Add 24 hours
    }
    
    const durationMinutes = wakeMinutesTotal - sleepMinutesTotal;
    return durationMinutes / 60; // Return hours
}

// Get all vitals data
db.all('SELECT * FROM vitals ORDER BY date DESC', [], (err, rows) => {
    if (err) {
        console.error('Error fetching vitals:', err.message);
        return;
    }
    
    console.log('📊 Daily Vitals Summary Analysis');
    console.log('================================\n');
    
    if (rows.length === 0) {
        console.log('No vitals data found. Start logging your daily habits!');
        db.close();
        return;
    }
    
    const today = new Date();
    const threeDaysAgo = new Date(today);
    threeDaysAgo.setDate(today.getDate() - 3);
    
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    // Format dates for comparison
    const formatDate = (date) => date.toISOString().split('T')[0];
    
    // Filter data for time ranges
    const recentData = rows.filter(row => new Date(row.date) >= threeDaysAgo);
    const weekData = rows.filter(row => new Date(row.date) >= sevenDaysAgo);
    
    // Calculate sleep duration averages for last 3 days
    console.log('😴 Last 3 Days Sleep Analysis');
    console.log('----------------------------');
    
    const sleepData = recentData.filter(row => row.sleep_time && row.wake_time);
    
    if (sleepData.length > 0) {
        const totalSleepDuration = sleepData.reduce((sum, row) => {
            const duration = calculateSleepDuration(row.sleep_time, row.wake_time);
            return sum + (duration || 0);
        }, 0);
        
        const avgSleepDuration = totalSleepDuration / sleepData.length;
        
        console.log(`Entries analyzed: ${sleepData.length}/3 days`);
        console.log(`Average sleep duration: ${avgSleepDuration.toFixed(1)} hours`);
        
        // Individual day breakdown
        sleepData.forEach(row => {
            const duration = calculateSleepDuration(row.sleep_time, row.wake_time);
            const sleepDate = new Date(row.date).toLocaleDateString('en-US', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
            });
            console.log(`  ${sleepDate}: ${duration?.toFixed(1)} hours (sleep: ${row.sleep_time}, wake: ${row.wake_time})`);
        });
    } else {
        console.log('No complete sleep data found for last 3 days');
    }
    
    console.log('\n💪 Gym Activity - Last Week');
    console.log('---------------------------');
    
    const gymDays = weekData.filter(row => row.gym === 1).length;
    console.log(`Gym visits in last 7 days: ${gymDays}/7 days`);
    
    if (gymDays > 0) {
        const gymDates = weekData
            .filter(row => row.gym === 1)
            .map(row => new Date(row.date).toLocaleDateString('en-US', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
            }));
        console.log(`Gym days: ${gymDates.join(', ')}`);
        
        const consistency = ((gymDays / 7) * 100).toFixed(1);
        console.log(`Weekly consistency: ${consistency}%`);
    }
    
    console.log('\n🧘 Yoga Activity - Last Week');
    console.log('--------------------------');
    
    const yogaDays = weekData.filter(row => row.yoga === 1).length;
    console.log(`Yoga sessions in last 7 days: ${yogaDays}/7 days`);
    
    if (yogaDays > 0) {
        const yogaDates = weekData
            .filter(row => row.yoga === 1)
            .map(row => new Date(row.date).toLocaleDateString('en-US', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
            }));
        console.log(`Yoga days: ${yogaDates.join(', ')}`);
        
        const consistency = ((yogaDays / 7) * 100).toFixed(1);
        console.log(`Weekly consistency: ${consistency}%`);
    }
    
    console.log('\n📈 Overall Weekly Summary');
    console.log('-----------------------');
    
    const totalDays = Math.min(rows.length, 7);
    const activeDays = weekData.filter(row => 
        row.gym === 1 || row.yoga === 1 || row.bath === 1 || row.morning_fast === 1
    ).length;
    
    console.log(`Total days tracked: ${rows.length} days`);
    console.log(`Active days (last 7 days): ${activeDays}/7 days`);
    
    if (activeDays > 0) {
        const activityRate = ((activeDays / 7) * 100).toFixed(1);
        console.log(`Activity rate: ${activityRate}%`);
    }
    
    // Bath and morning fast statistics
    const bathDays = weekData.filter(row => row.bath === 1).length;
    const fastDays = weekData.filter(row => row.morning_fast === 1).length;
    
    console.log(`🚿 Bath days (last 7 days): ${bathDays}/7`);
    console.log(`🍽️ Morning fast days (last 7 days): ${fastDays}/7`);
    
    // Recent notes
    console.log('\n📝 Recent Notes');
    console.log('---------------');
    const recentNotes = rows.slice(0, 5).filter(row => row.notes && row.notes.trim() !== '');
    
    if (recentNotes.length > 0) {
        recentNotes.forEach(row => {
            const noteDate = new Date(row.date).toLocaleDateString('en-US', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
            });
            console.log(`${noteDate}: ${row.notes.substring(0, 100)}${row.notes.length > 100 ? '...' : ''}`);
        });
    } else {
        console.log('No recent notes found');
    }
    
    console.log('\n✅ Analysis Complete');
    db.close();
});