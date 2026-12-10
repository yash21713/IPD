import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBank } from '../server/bank.js';
import { openDatabase } from '../server/database.js';
import { bankAction } from '../server/actions.js';
import { amountToPaise } from '../shared/money.js';

function fixture(t, time) {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  return createBank(db, time);
}

test('opens an isolated dummy account and posts a verified payment exactly once', t => {
  const bank = fixture(t);
  const first = bank.open();
  const second = bank.open();
  assert.equal(bank.open(first), first);
  const payment = bank.preview(first, { payee: 'ramesh', amount: '500.50' });
  assert.equal(payment.paise, 50_050);
  assert.equal(bank.snapshot(first).balance, 2_500_000);
  assert.equal(bank.review(second, payment.id, { accepted: true, method: 'tap' }).status, 410);
  assert.equal(bank.confirm(first, payment.id, { code: '000000' }).error, 'reviewRequired');
  const review = bank.review(first, payment.id, { accepted: true, method: 'voice' });
  assert.equal(bank.confirm(first, payment.id, { code: '000000' }).error, 'invalidCode');
  const result = bank.confirm(first, payment.id, { code: review.code });
  assert.equal(result.bank.balance, 2_449_950);
  assert.equal(bank.confirm(first, payment.id, { code: review.code }).bank.entries.length, 2);
  assert.equal(bank.snapshot(second).balance, 2_500_000);
});

test('rejects expired codes and prevents staged payments from overdrawing', t => {
  let now = 10;
  const bank = fixture(t, () => now);
  const account = bank.open();
  const bill = bank.preview(account, { payee: 'electricity', amount: '15000' });
  const other = bank.preview(account, { payee: 'water', amount: '15000' });
  const accept = id => bank.review(account, id, { accepted: true, method: 'tap' }).code;
  const billCode = accept(bill.id);
  const otherCode = accept(other.id);
  assert.equal(bank.confirm(account, bill.id, { code: billCode }).bank.balance, 1_000_000);
  assert.equal(bank.confirm(account, other.id, { code: otherCode }).error, 'notEnough');
  now += 185_000;
  assert.equal(bank.confirm(account, other.id, { code: otherCode }).error, 'expired');
});

test('routes a spoken amount to a draft and validates localized rupees', () => {
  assert.deepEqual(bankAction('Send 500 rupees to Ramesh', true), {
    type: 'bank', view: 'payment', kind: 'transfer', payee: 'ramesh', amount: '500',
  });
  assert.equal(amountToPaise('१०,०००.५०'), 1_000_050);
  assert.equal(amountToPaise('1,,20'), null);
});
