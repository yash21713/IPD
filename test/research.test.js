import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerChat } from '../server/chat.js';
import { readGoldRates, researchIntent, searchQuery } from '../server/research.js';

const page = (date, rate = '₹ 12,916') => '<span id="lblHeaderTextForTimeUnit">Gold Jewellery (PM)</span>' +
  '<span id="lblDate">' + date + '</span><span id="lblFineGold999">' + rate +
  '</span><span id="lblSellingPriceFor22KT">₹ 12,606</span>';

test('routes current prices and short gold-purity follow-ups to the current data', () => {
  assert.equal(researchIntent('What is the price of gold today?'), 'gold');
  assert.equal(researchIntent('आज सोने का भाव क्या है?'), 'gold');
  assert.equal(researchIntent('And 22 karat?', 'How much is gold today?'), 'gold');
  assert.equal(researchIntent('What is the current RBI repo rate?'), 'repo');
  assert.equal(researchIntent('Find current SBI FD rates'), 'sbi');
  assert.equal(researchIntent('What are the latest mutual fund rules?'), 'search');
  assert.equal(researchIntent('How does the repo rate work?'), null);
});

test('rejects future, stale and invalid dates in the gold feed', () => {
  const now = new Date('2026-12-10T04:00:00Z');
  const quote = readGoldRates(page('10/12/2026'), now);
  assert.deepEqual(quote.rates, { 22: 12606, 24: 12916 });
  assert.equal(quote.session, 'PM');
  for (const date of ['11/12/2026', '01/12/2026', '31/11/2026']) assert.equal(readGoldRates(page(date), now), null);
});

test('answers with a dated price and source without calling the model', async t => {
  const today = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(String(url), 'https://ibja.co/');
    return new Response(page(today));
  });
  const reply = await answerChat({ language: 'en', messages: [{ role: 'user', content: 'Gold price today for 10 grams of 22K?' }] });
  assert.equal(reply.mode, 'web');
  assert.match(reply.text, /1,26,060.*10 grams/);
  assert.equal(reply.sources[0].url, 'https://ibja.co/');
  assert.equal(fetch.mock.callCount(), 1);
});

test('removes personal identifiers from the provider query', () => {
  assert.equal(searchQuery('Latest fees for account 1234 5678 90 email test@example.com PAN ABCDE1234F'), 'Latest fees for account email PAN');
});
