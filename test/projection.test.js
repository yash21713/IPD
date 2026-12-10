import assert from 'node:assert/strict';
import { test } from 'node:test';
import { growthAction } from '../server/actions.js';
import { projectSavings } from '../shared/projection.js';

test('routes the quoted rupee amount and percentage to an FD projection', () => {
  const action = growthAction('I have 10,000 rupees. How will they grow if I invest them with an FD at an interest rate of 6%?');
  assert.deepEqual(action, { type: 'growth', product: 'fd', principal: '10000', rate: '6' });
  assert.equal(growthAction('What is the latest SBI FD rate?'), null);
  assert.deepEqual(growthAction('और ५ साल?', '₹१०,००० की एफडी ६% पर कितनी बढ़ेगी?'), {
    type: 'growth', product: 'fd', principal: '10000', rate: '6', months: 60,
  });
});

test('calculates quarterly interest and monthly deposits without crediting them early', () => {
  const fd = projectSavings({ product: 'fd', principal: 1_000_000, contribution: 500, rate: 6, months: 36 });
  assert.equal(fd.total, Math.round(1_000_000 * 1.015 ** 12));
  assert.equal(fd.interest, fd.total - 1_000_000);
  const monthly = projectSavings({ product: 'monthly', principal: 0, contribution: 100_000, rate: 12, months: 2 });
  assert.equal(monthly.total, 201_000);
  assert.equal(monthly.paid, 200_000);
  assert.equal(projectSavings({ product: 'monthly', principal: 50_000, contribution: 100, rate: 0, months: 12 }).total, 51_200);
});
