# Daily Vitals Dashboard

A modern, interactive dashboard for tracking and visualizing your daily wellness habits.

## Features

- 📊 **Real-time Dashboard** - Live data visualization from your SQLite database
- 🎯 **Overview Cards** - Key metrics with progress tracking
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 🧭 **Interactive Navigation** - Left sidebar for drill-down sections
- 📈 **Detailed Analytics** - Sleep, gym, yoga, and habit tracking

## Dashboard Sections

1. **Dashboard Overview** - Main summary with key wellness metrics
2. **Sleep Analysis** - Detailed sleep quality and duration analysis
3. **Gym Activity** - Workout tracking and consistency metrics
4. **Yoga Practice** - Yoga session tracking and benefits
5. **Daily Habits** - Comprehensive habit overview
6. **Health Trends** - Long-term trends and improvement suggestions

## File Structure

```
daily-vitals/
├── dashboard.html          # Main dashboard page
├── dashboard.css           # Dashboard styles
├── dashboard.js           # Dashboard logic and data handling
├── analyze-vitals.js      # Data analysis script
├── server.js              # Express server with API endpoints
├── vitals.db              # SQLite database
└── package.json          # Dependencies
```

## Viewing the Dashboard

### Method 1: Direct File Access
Open `dashboard.html` directly in your browser for static viewing.

### Method 2: Via Express Server (Recommended)
1. Ensure the server is running: `npm start`
2. Access the dashboard at: `http://localhost:3000/dashboard.html`
3. Or access the main API at: `http://localhost:3000/api/vitals`

## Dashboard Data

The dashboard automatically fetches real-time data from your `/api/vitals` endpoint and displays:

- **Overall Wellness Score** - Percentage of active days
- **Sleep Quality** - Average sleep duration with trends
- **Gym Activity** - Weekly workout consistency
- **Yoga Practice** - Weekly yoga session tracking
- **Daily Habits** - Bath, morning fast, and other habit metrics

## Customization

### Styling
- Modify `dashboard.css` to change colors, fonts, and layout
- Update the color gradients and card designs as needed

### Data Analysis
- Edit `analyze-vitals.js` to customize metrics calculations
- Add new health indicators or modify existing ones

### JavaScript Logic
- Update `dashboard.js` to add new interactive features
- Modify data fetching and display logic

## Technical Details

- **Frontend**: Pure HTML, CSS, and JavaScript
- **Backend**: Node.js with Express
- **Database**: SQLite with schema for sleep, gym, yoga, bath, morning_fast
- **Data Source**: Real-time API calls to `/api/vitals`
- **Auto-refresh**: Dashboard data updates every 5 minutes

## API Endpoints

- `GET /` - Main logging form
- `POST /log` - Submit new vitals data
- `GET /api/vitals` - Get all vitals data (JSON)
- `GET /api/vitals/today` - Get today's vitals (JSON)

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Data Persistence

All data is stored in the `vitals.db` SQLite database. The dashboard reads from this database and provides real-time analytics without any additional configuration.

## Usage Tips

1. **Start Simple** - Begin with the dashboard overview to get a quick snapshot
2. **Drill Down** - Use the left sidebar navigation to explore specific areas
3. **Track Trends** - Regular use helps identify patterns in your wellness routine
4. **Set Goals** - Use the progress bars to track improvement over time

## Future Enhancements

- Historical trend charts
- Weekly and monthly summaries
- Goal setting and tracking
- Export functionality for data
- Mobile app integration
- Email reports integration