import { guides, notices, references } from '../shared/guides.js';
import { hasLanguage } from '../shared/languages.js';
import { generateReply } from './ollama.js';
import { getResearch, researchIntent } from './research.js';
import { bankAction, growthAction, learningAction } from './actions.js';

const accountAction = /\b(?:my|mera|meri|majha)\s+(?:bank\s+)?(?:account balance|balance|transactions?|mini[ -]?statement)\b|^(?:please\s+)?(?:check|show|tell me)\s+(?:me\s+)?(?:my\s+)?(?:account\s+)?balance\b|^(?:please\s+)?(?:send|transfer|pay)\s+(?:₹|rs\.?\s*|inr\s*|money\b|\d)|(?:मेरा|मेरी|माझ्या|माझे|माझा).*(?:बैलेंस|बॅलन्स|शिल्लक|लेनदेन|व्यवहार)|(?:रुपये|रुपए|₹)\s*(?:पाठव|भेज)/iu;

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
  if (/\b(?:human help|talk to (?:a|an) (?:human|agent|advisor)|speak to (?:a|an) (?:human|agent|advisor)|contact (?:an? )?(?:agent|bank mitra)|request (?:staff|human) help)\b|कर्मचारी से बात|बैंक मित्र से बात|बँक मित्राशी बोल|कर्मचाऱ्याशी बोल/iu.test(question)) {
    return { handoff: { text: notices.support[language] ?? notices.support.en, sources: [], mode: 'tool', action: { type: 'support' } } };
  }
  const projection = !topic && growthAction(question, messages.at(-3)?.content);
  if (projection) {
    return { handoff: { text: notices.projection[language] ?? notices.projection.en, sources: [], mode: 'tool', action: projection } };
  }
  const action = bankAction(question, accountAction.test(question));
  if (action) {
    return { handoff: { text: notices.demo[language] ?? notices.demo.en, sources: [], mode: 'guide', action } };
  }
  const learning = !topic && learningAction(question);
  if (learning) {
    const notice = learning.view === 'quiz' ? notices.quiz : notices.schemeFinder;
    return { handoff: { text: notice[language] ?? notice.en, sources: [], mode: 'tool', action: learning } };
  }
  const matched = (text) => Object.keys(guides).filter(id => guides[id].keywords.test(text));
  const matches = [...new Set([topic, ...matched(question)].filter(Boolean))];
  const context = [...new Set([...matches, ...matched(messages.at(-3)?.content ?? '')])].slice(0, 3);
  const guide = matches.map(id => guides[id])[0];
  const fallback = guide ? { text: guide[language] ?? guide.en, sources: references(guide.sources), mode: 'guide' } : null;
  return {
    context,
    fallback,
    handoff: topic && guide[language] ? fallback : null,
    research: researchIntent(question, messages.at(-3)?.content),
  };
}

export async function answerChat(chat, signal, documents = []) {
  const { handoff, fallback, context, research } = prepareChat(chat);
  if (handoff) return handoff;
  if (research) {
    const { reply, evidence, links, hasHeadlines } = await getResearch(chat, research, signal);
    if (reply) return reply;
    const grounded = evidence.length && await generateReply(chat, context, signal, evidence);
    if (grounded) return grounded;
    return {
      text: (hasHeadlines ? notices.liveLinks : notices.liveUnavailable)[chat.language] ?? notices.liveUnavailable.en,
      sources: links.length ? links : (fallback?.sources ?? references(['rbi'])),
      mode: 'guide',
    };
  }
  return await generateReply(chat, context, signal, [], documents) ?? fallback;
}
