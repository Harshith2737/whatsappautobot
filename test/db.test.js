const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../db');

test('draft create and resolve workflow works', () => {
  const contactId = `test-${Date.now()}@s.whatsapp.net`;
  db.saveMessage({ contactId, contactName: 'Test User', direction: 'incoming', body: 'Hello there' });

  const history = db.getHistory(contactId, 5);
  assert.equal(history.length, 1);
  assert.equal(history[0].body, 'Hello there');

  const draftId = db.createDraft({
    contactId,
    contactName: 'Test User',
    incomingMessage: 'Hello there',
    draftText: 'Hey! I’m around.',
  });

  const draft = db.getDraft(draftId);
  assert.equal(draft.status, 'pending');

  db.resolveDraft(draftId, 'edited', 'Hey! I’m around now.');
  const updated = db.getDraft(draftId);
  assert.equal(updated.status, 'edited');
  assert.equal(updated.final_text, 'Hey! I’m around now.');
});
