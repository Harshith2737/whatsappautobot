const test = require('node:test');
const assert = require('node:assert/strict');

const { loadSettings, getToneProfile, shouldAutoSend } = require('../settings');
const claude = require('../claude');

test('contact-based tone settings resolve correctly', () => {
  const settings = loadSettings();
  settings.contactToneProfiles = [
    { id: 'family', label: 'Family', tone: 'warm and caring', match: 'mom', matchType: 'contains' },
    { id: 'work', label: 'Work', tone: 'professional and concise', match: 'alex@work.com', matchType: 'contains' },
  ];

  const familyProfile = getToneProfile({ contactName: 'Mom', contactId: '123' }, settings);
  const workProfile = getToneProfile({ contactName: 'Alex', contactId: 'alex@work.com' }, settings);

  assert.equal(familyProfile.tone, 'warm and caring');
  assert.equal(workProfile.tone, 'professional and concise');
});

test('claude module loads without crashing', () => {
  assert.equal(typeof claude.generateDraft, 'function');
});

test('auto-send rules trigger when enabled and matching', () => {
  const settings = loadSettings();
  settings.autoSendEnabled = true;
  settings.autoSendRules = [
    { id: 'one', label: 'Thanks', pattern: 'thanks', enabled: true },
    { id: 'two', label: 'Running late', pattern: 'running late', enabled: true },
  ];

  assert.equal(shouldAutoSend({ incomingMessage: 'Thanks for the update' }, settings), true);
  assert.equal(shouldAutoSend({ incomingMessage: 'How are you?' }, settings), false);
  assert.equal(shouldAutoSend({ incomingMessage: 'Running late, sorry' }, settings), true);
});
