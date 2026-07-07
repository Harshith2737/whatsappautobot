const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const db = require('./db');
const { generateDraft } = require('./claude');
const { shouldAutoSend } = require('./settings');

let client;
let onNewDraftCallback = () => {};

function initWhatsApp({ onNewDraft }) {
  onNewDraftCallback = onNewDraft || onNewDraftCallback;

  client = new Client({
    authStrategy: new LocalAuth({ dataPath: './data/wwebjs_auth' }),
    puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] },
  });

  client.on('qr', (qr) => {
    console.log('\nScan this QR code with WhatsApp (Linked Devices):\n');
    qrcode.generate(qr, { small: true });
  });

  client.on('ready', () => {
    console.log('✅ WhatsApp client connected and ready.');
  });

  client.on('disconnected', (reason) => {
    console.log('⚠️ WhatsApp disconnected:', reason);
  });

  client.on('message', async (msg) => {
    try {
      if (msg.from.includes('@g.us') || msg.from === 'status@broadcast') {
        return;
      }

      const contact = await msg.getContact();
      const contactId = msg.from;
      const contactName = contact.pushname || contact.name || contactId;
      const body = msg.body;

      if (!body || !body.trim()) {
        return;
      }

      db.saveMessage({ contactId, contactName, direction: 'incoming', body });

      const history = db.getHistory(contactId, 15);
      const draftText = await generateDraft({ history, contactName, incomingMessage: body, contactId });

      let shouldSendAutomatically = shouldAutoSend({ incomingMessage: body });
      const draftId = db.createDraft({
        contactId,
        contactName,
        incomingMessage: body,
        draftText,
      });

      onNewDraftCallback({
        id: draftId,
        contactId,
        contactName,
        incomingMessage: body,
        draftText,
        autoSend: shouldSendAutomatically,
      });

      if (shouldSendAutomatically) {
        await sendMessage(contactId, draftText);
        db.resolveDraft(draftId, 'auto-sent', draftText);
        console.log(`✨ Auto-sent draft #${draftId} for ${contactName}`);
      } else {
        console.log(`📝 New draft #${draftId} for ${contactName}: "${draftText}"`);
      }
    } catch (error) {
      console.error('Error handling incoming message:', error);
    }
  });

  client.initialize();
}

async function sendMessage(contactId, text) {
  if (!client) {
    throw new Error('WhatsApp client not initialized');
  }

  await client.sendMessage(contactId, text);
  db.saveMessage({ contactId, contactName: null, direction: 'outgoing', body: text });
}

module.exports = { initWhatsApp, sendMessage };
