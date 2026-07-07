const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'assistant.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id TEXT NOT NULL,
    contact_name TEXT,
    direction TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS drafts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id TEXT NOT NULL,
    contact_name TEXT,
    incoming_message TEXT NOT NULL,
    draft_text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    final_text TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    resolved_at TEXT
  );
`);

function saveMessage({ contactId, contactName, direction, body }) {
  db.prepare(`
    INSERT INTO messages (contact_id, contact_name, direction, body)
    VALUES (?, ?, ?, ?)
  `).run(contactId, contactName, direction, body);
}

function getHistory(contactId, limit = 15) {
  const rows = db.prepare(`
    SELECT direction, body, created_at FROM messages
    WHERE contact_id = ?
    ORDER BY id DESC LIMIT ?
  `).all(contactId, limit);
  return rows.reverse();
}

function createDraft({ contactId, contactName, incomingMessage, draftText }) {
  const info = db.prepare(`
    INSERT INTO drafts (contact_id, contact_name, incoming_message, draft_text)
    VALUES (?, ?, ?, ?)
  `).run(contactId, contactName, incomingMessage, draftText);
  return info.lastInsertRowid;
}

function getPendingDrafts() {
  return db.prepare(`SELECT * FROM drafts WHERE status = 'pending' ORDER BY id DESC`).all();
}

function getDraft(id) {
  return db.prepare(`SELECT * FROM drafts WHERE id = ?`).get(id);
}

function resolveDraft(id, status, finalText) {
  db.prepare(`
    UPDATE drafts SET status = ?, final_text = ?, resolved_at = datetime('now')
    WHERE id = ?
  `).run(status, finalText, id);
}

function getRecentLog(limit = 50) {
  return db.prepare(`
    SELECT * FROM drafts WHERE status != 'pending'
    ORDER BY COALESCE(resolved_at, created_at) DESC LIMIT ?
  `).all(limit);
}

module.exports = {
  saveMessage,
  getHistory,
  createDraft,
  getPendingDrafts,
  getDraft,
  resolveDraft,
  getRecentLog,
};
