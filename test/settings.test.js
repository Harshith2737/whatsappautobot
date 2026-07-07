const test = require('node:test');
const assert = require('node:assert/strict');

const { loadSettings, getToneProfile, shouldAutoSend } = require('../settings');

test('contact-based tone settings resolve correctly', () => {
  const settings = loadSettings();
  settings.contactToneProfiles = {
    family: { label: 'Family', tone: 'warm and caring' },
    work: { label: 'Work', tone: 'professional and concise' },
  };

  const familyProfile = getToneProfile({ contactName: 'Mom', contactId: '123' }, settings);
  const workProfile = getToneProfile({ contactName: 'Alex', contactId: 'alex@work.com' }, settings);

  assert.equal(familyProfile.tone, 'warm and caring');
  assert.equal(workProfile.tone, 'professional and concise');
});

test('auto-send rules trigger when enabled and matching', () => {
  const settings = loadSettings();
  settings.autoSendEnabled = true;
  settings.autoSendRules = [{ pattern: 'thanks', enabled: true }];

  assert.equal(shouldAutoSend({ incomingMessage: 'Thanks for the update' }, settings), true);
  assert.equal(shouldAutoSend({ incomingMessage: 'How are you?' }, settings), false);
});
