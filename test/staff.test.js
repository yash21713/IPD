import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBank } from '../server/bank.js';
import { openDatabase } from '../server/database.js';
import { createKnowledge } from '../server/knowledge.js';
import { supportStore } from '../server/staff.js';

test('support tickets are visible only to the sending demo account and staff can reply', t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const bank = createBank(db);
  const support = supportStore(db);
  const account = bank.open();
  const id = support.create(account, { language: 'en', message: 'Help with deposit. My OTP is 123456.' });
  assert.equal(support.mine(bank.open()).length, 0);
  assert.doesNotMatch(support.queue()[0].message, /123456/);
  assert.ok(support.update(id, { phase: 'resolved', reply: 'Ask for the current deposit brochure.' }));
  assert.equal(support.mine(account)[0].phase, 'resolved');
  assert.match(support.mine(account)[0].reply, /deposit brochure/);
});

test('publishes, updates and unpublishes staff references atomically with the index', t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const knowledge = createKnowledge(db);
  const document = { title: 'Kamal sample account', kind: 'circular', language: 'en',
    url: 'https://example.org/sample-circular', text: 'The Kamal sample account needs a contribution of 437 demo rupees.' };
  assert.equal(knowledge.save({ ...document, url: 'javascript:noop()' }), null);
  const id = knowledge.save(document);
  assert.match(knowledge.retrieve('Tell me about the Kamal account', 'en')[0].excerpt, /437/);
  assert.ok(knowledge.remove(id));
  assert.equal(knowledge.retrieve('Kamal', 'en').length, 0);
  assert.equal(knowledge.list()[0].published, 0);
  assert.equal(knowledge.save({ ...document, id, text: 'The revised Kamal sample account requires 542 demo rupees.' }), id);
  assert.match(knowledge.retrieve('Kamal', 'en')[0].excerpt, /542/);
});
