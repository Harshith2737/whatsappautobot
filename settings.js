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
    contactToneProfiles: {
      family: { label: 'Family', tone: 'warm and caring' },
      work: { label: 'Work', tone: 'professional and concise' },
    },
    defaultTone: 'casual and friendly',
  };
}

function ensureSettingsFile() {
  fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
  if (!fs.existsSync(SETTINGS_PATH)) {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(defaultSettings(), null, 2));
  }
}

function loadSettings() {
  ensureSettingsFile();
  const raw = fs.readFileSync(SETTINGS_PATH, 'utf8');
  const parsed = JSON.parse(raw);
  return {
    ...defaultSettings(),
    ...parsed,
    autoSendRules: Array.isArray(parsed.autoSendRules) ? parsed.autoSendRules : defaultSettings().autoSendRules,
    contactToneProfiles: parsed.contactToneProfiles || defaultSettings().contactToneProfiles,
  };
}

function saveSettings(settings) {
  ensureSettingsFile();
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

function getToneProfile(contact, settings = loadSettings()) {
  const contactId = String(contact?.contactId || '').toLowerCase();
  const contactName = String(contact?.contactName || '').toLowerCase();

  if (contactId.includes('family') || contactName.includes('mom') || contactName.includes('dad') || contactName.includes('sister') || contactName.includes('brother')) {
    return settings.contactToneProfiles.family || { label: 'Family', tone: settings.defaultTone };
  }

  if (contactId.includes('work') || contactName.includes('work') || contactName.includes('office') || contactName.includes('boss')) {
    return settings.contactToneProfiles.work || { label: 'Work', tone: settings.defaultTone };
  }

  return { label: 'Default', tone: settings.defaultTone };
}

function shouldAutoSend({ incomingMessage }, settings = loadSettings()) {
  if (!settings.autoSendEnabled) return false;
  const message = String(incomingMessage || '').toLowerCase();
  return settings.autoSendRules.some((rule) => rule.enabled && message.includes(String(rule.pattern || '').toLowerCase()));
}

module.exports = {
  defaultSettings,
  ensureSettingsFile,
  loadSettings,
  saveSettings,
  getToneProfile,
  shouldAutoSend,
};
