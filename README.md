# Quiz Arena — Multiplayer Quiz Website

A real-time quiz room app with QR-code joining, a host lobby, 45 Java questions across three 15-question levels, a leaderboard after each question, and a final leaderboard.

## Features
- Host creates a room and sets the maximum participant count (1–500).
- Generates a unique six-character room code, QR code, and shareable invite link.
- Participants scan the QR code or open the invite link, enter their names, and join the lobby.
- Host sees the live participant list and starts the quiz.
- 45 Java questions across three levels, 15 questions per level, 30 seconds each.
- Answers are automatically closed when each question timer expires.
- A question-wise leaderboard appears after every question.
- Final leaderboard sorts by correct answers, then total answer time (fastest first).
- Socket.IO broadcasts quiz events to all connected devices in real time.

## Requirements
- Node.js 18 or newer
- npm

## Run locally
1. Extract the project ZIP.
2. Open a terminal inside the project folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the server:
   ```bash
   npm start
   ```
5. Open `http://localhost:3000`.

For phones on the same Wi-Fi network, open the computer's local network IP and port 3000 (for example `http://192.168.1.5:3000`). Make sure the computer firewall allows incoming connections on port 3000. The QR code will use the host URL the browser connected to.

## Deploy for participants joining from anywhere
Deploy the project to a Node.js host that supports long-lived WebSocket connections (for example Render, Railway, or a VPS). Set the environment variable `PUBLIC_URL` to the public HTTPS URL of the deployed app, without a trailing slash. The generated QR code will then point to that public URL.

The server must remain running during a quiz. This starter version keeps active rooms in server memory, so rooms are cleared if the server restarts and it is intended to run as one server instance. For persistent historical results, multi-instance scaling, user accounts, or production-grade event recovery, add a database and shared Socket.IO adapter.

## Customize questions
Edit the `QUESTIONS` array near the top of `server.js`. Each question has:
- `text`: question text
- `options`: exactly four options
- `correct`: zero-based index of the correct option

The current quiz uses 30 seconds per question. Change `QUESTION_TIME_MS` in `server.js` and the matching timer values in `public/app.js` together if you want a different duration.

## Ranking rules
1. Higher number of correct answers ranks first.
2. If scores are tied, the lower total answer time ranks first.
3. If still tied, names are sorted alphabetically.

## Important
This is a working starter project, not a permanently hosted website. The ZIP contains the source code; it must be run locally or deployed to a Node.js hosting service before participants can scan and join from their own devices.
