import { guides, notices, references } from '../shared/guides.js';
import { hasLanguage } from '../shared/languages.js';
import { generateReply } from './ollama.js';

const accountAction = /\b(?:my|mera|meri|majha)\s+(?:bank\s+)?(?:account balance|balance|transactions?|mini[ -]?statement)\b|^(?:please\s+)?(?:check|show|tell me)\s+(?:me\s+)?(?:my\s+)?(?:account\s+)?balance\b|^(?:please\s+)?(?:send|transfer|pay)\s+(?:₹|rs\.?\s*|inr\s*|money\b|\d)|(?:मेरा|मेरी|माझ्या|माझे|माझा).*(?:बैलेंस|बॅलन्स|शिल्लक|लेनदेन|व्यवहार)|(?:रुपये|रुपए|₹)\s*(?:पाठव|भेज)/iu;
const liveFacts = /\b(?:today'?s?|latest|current|right now|as of|updated|202[6-9])\b.*\b(?:rate|charges?|fees?|rules?|limit|deadline|eligibility)\b|\b(?:rate|charges?|fees?|rules?|limit|deadline|eligibility)\b.*\b(?:today|latest|current|right now|202[6-9])\b|(?:आज|ताज़ा|ताजा|अभी|सध्या|नवीन).*(?:दर|ब्याज|व्याज|शुल्क|मर्यादा|नियम|सीमा)|(?:दर|ब्याज|व्याज|शुल्क|मर्यादा|नियम|सीमा).*(?:आज|अभी|सध्या)/iu;

export function readChat(body) {
  if (!hasLanguage(body?.language) || !Array.isArray(body.messages) || body.messages.length > 11) return null;
  const messages = body.messages;
  if (messages.length % 2 !== 1) return null;
  for (const [index, message] of messages.entries()) {
    const role = index % 2 === 0 ? 'user' : 'assistant';
    const max = role === 'user' ? 600 : 2200;
    if (message?.role !== role || typeof message.content !== 'string' ||
        !message.content.trim() || message.content.length > max) return null;
  }
  if (body.topic !== undefined && (typeof body.topic !== 'string' || !Object.hasOwn(guides, body.topic))) return null;
  return {
    language: body.language,
    messages: messages.map(({ role, content }) => ({ role, content: content.trim() })),
    topic: body.topic,
  };
}

export function prepareChat({ messages, language, topic }) {
  const question = messages.at(-1).content;
  if (accountAction.test(question)) {
    return { handoff: { text: notices.private[language], sources: [], mode: 'guide' } };
  }
  const matched = (text) => Object.keys(guides).filter(id => guides[id].keywords.test(text));
  const matches = [...new Set([topic, ...matched(question)].filter(Boolean))];
  if (liveFacts.test(question)) {
    const official = matches.length ? matches.flatMap(id => guides[id].sources) : ['rbi'];
    return { handoff: { text: notices.current[language], sources: references(official), mode: 'guide' } };
  }
  const context = [...new Set([...matches, ...matched(messages.at(-3)?.content ?? '')])].slice(0, 3);
  const guide = matches.map(id => guides[id])[0];
  const fallback = guide ? { text: guide[language], sources: references(guide.sources), mode: 'guide' } : null;
  return {
    context,
    fallback,
    handoff: topic ? fallback : null,
  };
}

export async function answerChat(chat, signal) {
  const { handoff, fallback, context } = prepareChat(chat);
  if (handoff) return handoff;
  return await generateReply(chat, context, signal) ?? fallback;
}
