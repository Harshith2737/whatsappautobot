const Anthropic = require('@anthropic-ai/sdk');
const { getToneProfile } = require('./settings');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function buildStyleProfile(toneProfile = {}) {
  const label = toneProfile.label || 'Default';
  const tone = toneProfile.tone || 'casual and friendly';

  return `
- Tone: casual and friendly with friends, slightly more professional with colleagues, warm with family.
- Message length: short and natural (1-4 lines) unless the topic needs detail.
- Emojis: used moderately, especially 😂 🔥 👍 when it fits naturally.
- Background: the user balances work, friends, and personal goals, values genuine connection, and keeps things straightforward.
- Current contact profile: ${label} — ${tone}
`.trim();
}

const FEW_SHOT_EXAMPLES = `
User: Hey, free this weekend?
Harshith: Nah bro, got some work piled up. Next week maybe?

User: Did you see the match last night?
Harshith: Brooo that last goal was insane 🔥 What a game!
`.trim();

async function generateDraft({ history, contactName, incomingMessage, contactId }) {
  const toneProfile = getToneProfile({ contactName, contactId });
  const styleProfile = buildStyleProfile(toneProfile);

  if (!process.env.ANTHROPIC_API_KEY) {
    return `Hey, I’m keeping it simple for now. ${incomingMessage ? 'I’ll reply once I’m set up.' : ''}`.trim();
  }

  const historyText = history
    .map((item) => `${item.direction === 'incoming' ? contactName || 'Them' : 'Harshith'}: ${item.body}`)
    .join('\n');

  const systemPrompt = `
You are drafting a WhatsApp reply for review before it is sent.
Write the reply as if the user were texting naturally. Output only the message text.

=== STYLE ===
${styleProfile}

=== EXAMPLES ===
${FEW_SHOT_EXAMPLES}

Rules:
1. Keep it natural and brief.
2. Do not invent facts or commitments.
3. If the message seems sensitive or requires careful consideration, write a safe short holding reply.
`.trim();

  const userContent = `
Conversation history with ${contactName || 'this contact'}:
${historyText || '(no prior history)'}

New incoming message: "${incomingMessage}"

Draft the reply:
`.trim();

  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-latest',
    max_tokens: 250,
    system: systemPrompt,
    messages: [{ role: 'user', content: userContent }],
  });

  return response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
    .trim();
}

module.exports = { generateDraft };
