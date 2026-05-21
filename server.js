const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));

// Initialize SQLite database
const db = new sqlite3.Database('./vitals.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    createTable();
  }
});

// Create table if not exists
function createTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS vitals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT UNIQUE NOT NULL,
      sleep_time TEXT,
      wake_time TEXT,
      yoga INTEGER DEFAULT 0,
      gym INTEGER DEFAULT 0,
      bath INTEGER DEFAULT 0,
      morning_fast INTEGER DEFAULT 0,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `;
  db.run(sql, (err) => {
    if (err) {
      console.error('Error creating table:', err.message);
    } else {
      console.log('Vitals table ready');
    }
  });
}

// GET / - Serve the daily logging form
app.get('/', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  // Check if already logged today
  db.get('SELECT * FROM vitals WHERE date = ?', [today], (err, row) => {
    if (err) {
      console.error(err);
    }
    
    const alreadyLogged = row !== undefined;
    
    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Daily Vitals Logger</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      max-width: 500px;
      width: 100%;
    }
    h1 {
      color: #333;
      margin-bottom: 10px;
      text-align: center;
    }
    .date {
      text-align: center;
      color: #666;
      margin-bottom: 30px;
      font-size: 14px;
    }
    .already-logged {
      background: #e8f5e9;
      border: 1px solid #4caf50;
      border-radius: 10px;
      padding: 15px;
      margin-bottom: 20px;
      text-align: center;
      color: #2e7d32;
    }
    .form-group {
      margin-bottom: 20px;
    }
    label {
      display: block;
      margin-bottom: 8px;
      color: #555;
      font-weight: 500;
    }
    input[type="time"],
    input[type="text"] {
      width: 100%;
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      font-size: 16px;
      transition: border-color 0.3s;
    }
    input[type="time"]:focus,
    input[type="text"]:focus {
      outline: none;
      border-color: #667eea;
    }
    .checkbox-group {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin-top: 10px;
    }
    .checkbox-item {
      display: flex;
      align-items: center;
      padding: 12px;
      background: #f5f5f5;
      border-radius: 10px;
      cursor: pointer;
      transition: all 0.3s;
    }
    .checkbox-item:hover {
      background: #e8e8e8;
    }
    .checkbox-item input[type="checkbox"] {
      width: 20px;
      height: 20px;
      margin-right: 10px;
      cursor: pointer;
    }
    .checkbox-item label {
      margin: 0;
      cursor: pointer;
      flex: 1;
    }
    .notes {
      width: 100%;
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      font-size: 16px;
      resize: vertical;
      min-height: 80px;
      font-family: inherit;
    }
    .notes:focus {
      outline: none;
      border-color: #667eea;
    }
    button {
      width: 100%;
      padding: 15px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    button:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
    }
    button:active {
      transform: translateY(0);
    }
    .icon {
      font-size: 20px;
      margin-right: 5px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🌅 Daily Vitals Logger</h1>
    <p class="date">${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
    
    ${alreadyLogged ? '<div class="already-logged">✅ You have already logged today\'s vitals! Feel free to update them.</div>' : ''}
    
    <form action="/log" method="POST">
      <input type="hidden" name="date" value="${today}">
      
      <div class="form-group">
        <label>😴 What time did you sleep last night?</label>
        <input type="time" name="sleep_time" value="${row?.sleep_time || ''}" required>
      </div>
      
      <div class="form-group">
        <label>🌞 What time did you wake up?</label>
        <input type="time" name="wake_time" value="${row?.wake_time || ''}" required>
      </div>
      
      <div class="form-group">
        <label>✅ Daily Habits</label>
        <div class="checkbox-group">
          <div class="checkbox-item">
            <input type="checkbox" id="yoga" name="yoga" value="1" ${row?.yoga ? 'checked' : ''}>
            <label for="yoga">🧘 Yoga</label>
          </div>
          <div class="checkbox-item">
            <input type="checkbox" id="gym" name="gym" value="1" ${row?.gym ? 'checked' : ''}>
            <label for="gym">💪 Gym</label>
          </div>
          <div class="checkbox-item">
            <input type="checkbox" id="bath" name="bath" value="1" ${row?.bath ? 'checked' : ''}>
            <label for="bath">🚿 Bath</label>
          </div>
          <div class="checkbox-item">
            <input type="checkbox" id="morning_fast" name="morning_fast" value="1" ${row?.morning_fast ? 'checked' : ''}>
            <label for="morning_fast">🍽️ Morning Fast</label>
          </div>
        </div>
      </div>
      
      <div class="form-group">
        <label>📝 Notes (optional)</label>
        <textarea name="notes" class="notes" placeholder="How are you feeling today? Any observations...">${row?.notes || ''}</textarea>
      </div>
      
      <button type="submit">${alreadyLogged ? 'Update Today\'s Vitals' : 'Log Today\'s Vitals'}</button>
    </form>
  </div>
</body>
</html>
    `);
  });
});

// POST /log - Save the vitals data
app.post('/log', (req, res) => {
  const { date, sleep_time, wake_time, yoga, gym, bath, morning_fast, notes } = req.body;
  
  const data = {
    date,
    sleep_time,
    wake_time,
    yoga: yoga ? 1 : 0,
    gym: gym ? 1 : 0,
    bath: bath ? 1 : 0,
    morning_fast: morning_fast ? 1 : 0,
    notes: notes || ''
  };
  
  const sql = `
    INSERT INTO vitals (date, sleep_time, wake_time, yoga, gym, bath, morning_fast, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET
      sleep_time = excluded.sleep_time,
      wake_time = excluded.wake_time,
      yoga = excluded.yoga,
      gym = excluded.gym,
      bath = excluded.bath,
      morning_fast = excluded.morning_fast,
      notes = excluded.notes,
      created_at = CURRENT_TIMESTAMP
  `;
  
  db.run(sql, [
    data.date, data.sleep_time, data.wake_time,
    data.yoga, data.gym, data.bath, data.morning_fast, data.notes
  ], function(err) {
    if (err) {
      console.error('Error saving vitals:', err.message);
      return res.status(500).send('Error saving vitals');
    }
    console.log(`Vitals saved for ${data.date}`);
    res.redirect('/thanks');
  });
});

// GET /thanks - Thank you page
app.get('/thanks', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Thanks for Logging!</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      padding: 60px 40px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      max-width: 500px;
      width: 100%;
      text-align: center;
    }
    .success-icon {
      font-size: 80px;
      margin-bottom: 20px;
    }
    h1 {
      color: #333;
      margin-bottom: 15px;
      font-size: 32px;
    }
    p {
      color: #666;
      font-size: 18px;
      margin-bottom: 30px;
      line-height: 1.6;
    }
    .stats {
      background: #f8f9fa;
      border-radius: 15px;
      padding: 20px;
      margin-bottom: 30px;
    }
    .stats h3 {
      color: #555;
      margin-bottom: 15px;
      font-size: 16px;
    }
    .streak {
      display: flex;
      justify-content: center;
      gap: 30px;
    }
    .streak-item {
      text-align: center;
    }
    .streak-number {
      font-size: 36px;
      font-weight: bold;
      color: #667eea;
    }
    .streak-label {
      font-size: 14px;
      color: #888;
    }
    .btn {
      display: inline-block;
      padding: 15px 30px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      text-decoration: none;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 600;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
    }
    .motivation {
      margin-top: 25px;
      font-style: italic;
      color: #888;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="success-icon">🎉</div>
    <h1>Thank You!</h1>
    <p>Your daily vitals have been logged successfully.<br>Keep up the great work on your wellness journey!</p>
    
    <div class="stats">
      <h3>📊 Your Wellness Streak</h3>
      <div class="streak">
        <div class="streak-item">
          <div class="streak-number">${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
          <div class="streak-label">Logged Today</div>
        </div>
      </div>
    </div>
    
    <a href="/" class="btn">Log Another Entry</a>
    
    <p class="motivation">"Small daily improvements lead to stunning results." 💪</p>
  </div>
</body>
</html>
  `);
});

// GET /api/vitals - Get all vitals (API endpoint)
app.get('/api/vitals', (req, res) => {
  db.all('SELECT * FROM vitals ORDER BY date DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// GET /api/vitals/today - Get today's vitals
app.get('/api/vitals/today', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  db.get('SELECT * FROM vitals WHERE date = ?', [today], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(row || { message: 'No data for today' });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Daily Vitals API running on http://localhost:${PORT}`);
  console.log(`📋 Form available at: http://localhost:${PORT}/`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed');
    process.exit(0);
  });
});