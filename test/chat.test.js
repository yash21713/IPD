import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerChat, readChat } from '../server/chat.js';
import { guides, topics } from '../shared/guides.js';
import { languages } from '../shared/languages.js';

function question(content, language = 'en', topic) {
  return { language, topic, messages: [{ role: 'user', content }] };
}

test('all localized topics can answer immediately from official guides', async () => {
  for (const language of Object.keys(languages)) {
    for (const topic of topics) {
      const answer = await answerChat(readChat(question('Guide question', language, topic)));
      assert.equal(answer.mode, 'guide');
      assert.equal(answer.text, guides[topic][language]);
      assert.ok(answer.sources.every(source => source.url.startsWith('https://')));
    }
  }
});

test('requests about live rates and personal account access take the official handoff', async () => {
  const rates = await answerChat(readChat(question('What is the current RBI repo rate?')));
  assert.equal(rates.mode, 'guide');
  assert.doesNotMatch(rates.text, /\d+\s*%/);
  const balance = await answerChat(readChat(question('Check my balance')));
  assert.equal(balance.mode, 'guide');
  assert.match(balance.text, /official app/);
});

test('chat validation rejects invalid languages, topic types and role order', () => {
  assert.equal(readChat(question('What is UPI?', 'xx')), null);
  assert.equal(readChat(question('What is UPI?', 'en', ['upi'])), null);
  assert.equal(readChat({ language: 'en', messages: [{ role: 'assistant', content: 'Hello' }] }), null);
  assert.equal(readChat(question(' ')), null);
  assert.equal(readChat(question('a'.repeat(601))), null);
});
