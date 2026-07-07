require('dotenv').config();
const path = require('path');
const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');

const db = require('./db');
const { initWhatsApp, sendMessage } = require('./whatsapp');
const { loadSettings, saveSettings } = require('./settings');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

function broadcast(payload) {
  const message = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(message);
    }
  });
}

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/drafts/pending', (_req, res) => {
  res.json(db.getPendingDrafts());
});

app.get('/api/drafts/log', (_req, res) => {
  res.json(db.getRecentLog());
});

app.get('/api/settings', (_req, res) => {
  res.json(loadSettings());
});

app.post('/api/settings', (req, res) => {
  const settings = { ...loadSettings(), ...req.body };
  saveSettings(settings);
  res.json(settings);
});

app.post('/api/drafts/:id/approve', async (req, res) => {
  try {
    const draft = db.getDraft(req.params.id);
    if (!draft || draft.status !== 'pending') {
      return res.status(404).json({ error: 'Draft not found or already resolved' });
    }

    await sendMessage(draft.contact_id, draft.draft_text);
    db.resolveDraft(draft.id, 'approved', draft.draft_text);
    broadcast({ type: 'resolved', id: draft.id });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/drafts/:id/edit-send', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const draft = db.getDraft(req.params.id);
    if (!draft || draft.status !== 'pending') {
      return res.status(404).json({ error: 'Draft not found or already resolved' });
    }

    const cleanedText = String(text).trim();
    await sendMessage(draft.contact_id, cleanedText);
    db.resolveDraft(draft.id, 'edited', cleanedText);
    broadcast({ type: 'resolved', id: draft.id });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/drafts/:id/skip', (req, res) => {
  const draft = db.getDraft(req.params.id);
  if (!draft || draft.status !== 'pending') {
    return res.status(404).json({ error: 'Draft not found or already resolved' });
  }

  db.resolveDraft(draft.id, 'skipped', null);
  broadcast({ type: 'resolved', id: draft.id });
  res.json({ ok: true });
});

const PORT = process.env.DASHBOARD_PORT || 3000;

server.listen(PORT, () => {
  console.log(`\n🖥️  Dashboard running at http://localhost:${PORT}\n`);
});

initWhatsApp({
  onNewDraft: (draft) => broadcast({ type: 'new_draft', draft }),
});
