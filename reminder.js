// Daily Vitals Reminder Script
// Sends a Discord message with the form link

const http = require('http');

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || '';
const FORM_URL = process.env.FORM_URL || 'http://your-server-ip:3000';

// Discord embed message for daily reminder
const createReminderMessage = () => {
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
  
  return {
    embeds: [{
      title: "🌅 Daily Vitals Check-In",
      description: `Good morning! It's **${today}**\n\nTime to log your daily wellness habits. 💪`,
      color: 0x667eea,
      fields: [
        {
          name: "😴 Sleep Time",
          value: "What time did you sleep?",
          inline: true
        },
        {
          name: "🌞 Wake Time",
          value: "What time did you wake up?",
          inline: true
        },
        {
          name: "✅ Habits to Track",
          value: "🧘 Yoga | 💪 Gym | 🚿 Bath | 🍽️ Morning Fast"
        }
      ],
      footer: {
        text: "Stay consistent with your wellness goals!"
      },
      timestamp: new Date().toISOString()
    }],
    components: [
      {
        type: 1,
        components: [
          {
            type: 2,
            style: 5,
            label: "📝 Log Today's Vitals",
            url: FORM_URL,
            emoji: {
              name: "📝"
            }
          }
        ]
      }
    ]
  };
};

// Simple Discord webhook sender
async function sendDiscordReminder() {
  return new Promise((resolve, reject) => {
    const message = createReminderMessage();
    
    // If no webhook URL is set, just log the message
    if (!DISCORD_WEBHOOK_URL) {
      console.log('=== DAILY VITALS REMINDER ===');
      console.log(`Date: ${new Date().toLocaleDateString()}`);
      console.log(`Form URL: ${FORM_URL}`);
      console.log('Message:', JSON.stringify(message, null, 2));
      console.log('=============================');
      console.log('\n⚠️  Note: Set DISCORD_WEBHOOK_URL environment variable to send actual Discord messages');
      resolve();
      return;
    }
    
    const url = new URL(DISCORD_WEBHOOK_URL);
    const data = JSON.stringify(message);
    
    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };
    
    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 204 || res.statusCode === 200) {
          console.log('✅ Discord reminder sent successfully!');
          resolve();
        } else {
          console.error(`❌ Failed to send reminder. Status: ${res.statusCode}`);
          console.error('Response:', responseData);
          reject(new Error(`Discord API error: ${res.statusCode}`));
        }
      });
    });
    
    req.on('error', (error) => {
      console.error('Error sending Discord message:', error);
      reject(error);
    });
    
    req.write(data);
    req.end();
  });
}

// Run the reminder
sendDiscordReminder()
  .then(() => {
    console.log('Reminder script completed');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Reminder script failed:', err);
    process.exit(1);
  });