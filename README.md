# WhatsApp AutoBot

A privacy-conscious WhatsApp assistant prototype that drafts replies with Claude, shows them in a local dashboard, and only sends after your approval.

## What it does

- Watches incoming WhatsApp messages
- Generates a short draft reply based on recent chat history
- Stores drafts and conversation history in SQLite
- Shows pending drafts in a simple dashboard
- Lets you send, edit, or skip each draft

## Tech stack

- Node.js + Express
- WhatsApp Web via whatsapp-web.js
- SQLite via better-sqlite3
- WebSocket live updates
- Anthropic Claude for draft generation

## Quick start

1. Install dependencies
   ```bash
   npm install
   ```
2. Create your environment file
   ```bash
   cp .env.example .env
   ```
3. Add your Anthropic API key to .env
4. Start the app
   ```bash
   npm start
   ```
5. Scan the QR code with WhatsApp (Linked Devices)
6. Open the dashboard at http://localhost:3000

## Project structure

- server.js — Express server and draft approval API
- whatsapp.js — WhatsApp client and message handling
- claude.js — Claude-powered draft generation
- db.js — SQLite storage and query helpers
- public/index.html — approval dashboard UI

## Notes

- This uses whatsapp-web.js, which is unofficial and may violate WhatsApp's terms of service.
- Treat the project as a personal prototype and keep your data local.
- The app is intentionally conservative: nothing is sent automatically.

