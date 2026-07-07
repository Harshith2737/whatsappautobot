const fs = require('fs');
const path = require('path');

const SETTINGS_PATH = path.join(__dirname, 'data', 'settings.json');

function defaultSettings() {
  return {
    autoSendEnabled: false,
    autoSendRules: [
      { id: 'quick-thanks', label: 'Quick thanks', pattern: 'thanks', enabled: true },
      { id: 'running-late', label: 'Running late', pattern: 'running late', enabled: false },
    ],
    contactToneProfiles: [
      { id: 'family', label: 'Family', tone: 'warm and caring', match: 'mom', matchType: 'contains' },
      { id: 'work', label: 'Work', tone: 'professional and concise', match: 'work', matchType: 'contains' },
    ],
    defaultTone: 'casual and friendly',
    onboardingComplete: false,
  };
}

function ensureSettingsFile() {
  fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
  if (!fs.existsSync(SETTINGS_PATH)) {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(defaultSettings(), null, 2));
  }
}

function normalizeSettings(parsed = {}) {
  const defaults = defaultSettings();
  const contactToneProfiles = Array.isArray(parsed.contactToneProfiles)
    ? parsed.contactToneProfiles
    : Object.entries(parsed.contactToneProfiles || {}).map(([key, value]) => ({ id: key, label: value.label || key, tone: value.tone || defaults.defaultTone, match: value.match || key, matchType: value.matchType || 'contains' }));

  return {
    ...defaults,
    ...parsed,
    autoSendRules: Array.isArray(parsed.autoSendRules) ? parsed.autoSendRules : defaults.autoSendRules,
    contactToneProfiles,
    defaultTone: parsed.defaultTone || defaults.defaultTone,
  };
}

function loadSettings() {
  ensureSettingsFile();
  const raw = fs.readFileSync(SETTINGS_PATH, 'utf8');
  const parsed = JSON.parse(raw);
  return normalizeSettings(parsed);
}

function saveSettings(settings) {
  ensureSettingsFile();
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

function getToneProfile(contact, settings = loadSettings()) {
  const contactId = String(contact?.contactId || '').toLowerCase();
  const contactName = String(contact?.contactName || '').toLowerCase();
  const profiles = Array.isArray(settings.contactToneProfiles) ? settings.contactToneProfiles : [];

  for (const profile of profiles) {
    const matchValue = String(profile.match || '').toLowerCase();
    const matchType = profile.matchType || 'contains';
    const matches = matchType === 'exact'
      ? (contactId === matchValue || contactName === matchValue)
      : (contactId.includes(matchValue) || contactName.includes(matchValue));

    if (matches) {
      return profile;
    }
  }

  return { label: 'Default', tone: settings.defaultTone };
}

function shouldAutoSend({ incomingMessage }, settings = loadSettings()) {
  if (!settings.autoSendEnabled) return false;
  const message = String(incomingMessage || '').toLowerCase();
  return (settings.autoSendRules || []).some((rule) => rule.enabled && message.includes(String(rule.pattern || '').toLowerCase()));
}

module.exports = {
  defaultSettings,
  ensureSettingsFile,
  normalizeSettings,
  loadSettings,
  saveSettings,
  getToneProfile,
  shouldAutoSend,
};
