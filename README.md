# Daily Vitals Logger

A simple Node.js/Express API for tracking daily wellness habits.

## Features

- 📝 **Daily Logging Form** - Track sleep time, wake time, yoga, gym, bath, and morning fast
- 💾 **SQLite Database** - Persistent storage for all your vitals
- 📱 **Mobile-Friendly** - Responsive design works on all devices
- 🔔 **Discord Reminders** - Daily reminders via cron job

## Installation

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or for development with auto-reload
npm run dev
```

## Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Daily logging form |
| POST | `/log` | Submit vitals data |
| GET | `/thanks` | Thank you page |
| GET | `/api/vitals` | Get all vitals (JSON) |
| GET | `/api/vitals/today` | Get today's vitals (JSON) |

## Discord Reminders

Set up a cron job to send daily reminders to Discord:

1. Create a Discord webhook in your server:
   - Server Settings → Integrations → Webhooks → New Webhook
   - Copy the webhook URL

2. Set environment variable:
   ```bash
   export DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
   export FORM_URL="http://your-server-ip:3000"
   ```

3. Run the reminder manually:
   ```bash
   node reminder.js
   ```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `DISCORD_WEBHOOK_URL` | Discord webhook for reminders | (none) |
| `FORM_URL` | Public URL of the form | http://localhost:3000 |

## Database Schema

The SQLite database (`vitals.db`) stores:

- `date` - Date of the log entry (YYYY-MM-DD)
- `sleep_time` - Time went to sleep
- `wake_time` - Time woke up
- `yoga` - Did yoga (0/1)
- `gym` - Went to gym (0/1)
- `bath` - Took bath (0/1)
- `morning_fast` - Did morning fast (0/1)
- `notes` - Optional notes
- `created_at` - Timestamp