import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { isDemoMode } from './services/ai.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET is missing or too short. Set a long random value in server/.env');
  process.exit(1);
}

const port = process.env.PORT || 5000;

connectDB()
  .then(() => {
    createApp().listen(port, () => {
      console.log(`FreelanceFlow API running on http://localhost:${port}`);
      console.log(isDemoMode() ? 'AI: DEMO MODE (set GEMINI_API_KEY for real AI)' : `AI: Gemini (${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'})`);
    });
  })
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
