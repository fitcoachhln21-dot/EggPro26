# Smart Scheduler AI

An intelligent college timetable management system powered by Gemini AI.

## 🚀 Features
- **AI Scheduling**: Automatic time table generation based on difficulty and time of day.
- **Smart Substitutions**: Gemini AI suggests the best substitute teacher when someone is absent.
- **Attendance Kiosk**: Face recognition (simulation) and manual attendance tracking.
- **Analytics**: Workload distribution and productivity scoring.
- **PWA Ready**: Installable on Desktop and Mobile.

## 🛠️ Installation

1. **Install Dependencies**
   Make sure you have Node.js installed.
   ```bash
   npm install
   ```

2. **Configure API Key**
   Create a `.env` file in the root directory:
   ```env
   API_KEY=your_gemini_api_key_here
   ```

3. **Run the App**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

## 📂 Project Structure
- `ai/`: Gemini API and Scheduler logic
- `backend/`: Export and Notification services
- `components/`: React UI components
- `database/`: Data models and constants

## 📱 Mobile Usage
This app supports PWA installation.
1. Open the app in Chrome/Safari on mobile (ensure your phone and computer are on the same WiFi).
2. Access via `http://YOUR_PC_IP:5173`.
3. Tap "Add to Home Screen".
