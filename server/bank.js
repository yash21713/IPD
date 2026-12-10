import { createHash, randomInt, randomUUID } from 'node:crypto';
import { payees } from '../shared/bank.js';
import { amountToPaise } from '../shared/money.js';
import { transaction } from './database.js';

const previewLifetime = 5 * 60_000;
const codeLifetime = 3 * 60_000;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u;
const result = (status, error) => ({ status, error });
const digest = (id, code) => createHash('sha256').update(id + ':' + code).digest('hex');

export function createBank(db, clock = Date.now) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, balance INTEGER NOT NULL CHECK(balance >= 0));' +
    'CREATE TABLE IF NOT EXISTS ledger (id TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), ' +
    'kind TEXT NOT NULL, payee TEXT, paise INTEGER NOT NULL, created INTEGER NOT NULL);' +
    'CREATE INDEX IF NOT EXISTS ledger_by_account ON ledger(account, created DESC);' +
    'CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), ' +
    'payee TEXT NOT NULL, paise INTEGER NOT NULL CHECK(paise > 0), expires INTEGER NOT NULL, ' +
    'stage TEXT NOT NULL, demo_code TEXT, tries INTEGER NOT NULL DEFAULT 0, reviewed_with TEXT);'
  );
  const sql = {
    account: db.prepare('SELECT balance FROM accounts WHERE id = ?'),
    addAccount: db.prepare('INSERT INTO accounts (id, balance) VALUES (?, ?)'),
    entries: db.prepare('SELECT id, kind, payee, paise, created FROM ledger WHERE account=? ORDER BY created DESC, rowid DESC LIMIT 30'),
    entry: db.prepare('INSERT INTO ledger (id,account,kind,payee,paise,created) VALUES (?,?,?,?,?,?)'),
    getPayment: db.prepare('SELECT * FROM payments WHERE account=? AND id=?'),
    addPayment: db.prepare('INSERT INTO payments (id,account,payee,paise,expires,stage) VALUES (?,?,?,?,?,?)'),
    clearExpired: db.prepare("DELETE FROM payments WHERE account=? AND expires<=? AND stage!='posted'"),
    issue: db.prepare("UPDATE payments SET stage='code', demo_code=?, expires=?, reviewed_with=? WHERE id=?"),
    wrong: db.prepare('UPDATE payments SET tries=tries+1 WHERE id=?'),
    debit: db.prepare('UPDATE accounts SET balance=balance-? WHERE id=? AND balance>=?'),
    finish: db.prepare("UPDATE payments SET stage='posted', demo_code=NULL WHERE id=?"),
  };
  function open(candidate) {
    if (uuid.test(candidate ?? '') && sql.account.get(candidate)) return candidate;
    const id = randomUUID();
    const credit = 2_500_000;
    transaction(db, () => {
      sql.addAccount.run(id, credit);
      sql.entry.run(randomUUID(), id, 'opening', null, credit, clock());
    });
    return id;
  }

  function snapshot(account) {
    return {
      account: 'DEMO-' + account.slice(0, 4).toUpperCase(),
      balance: sql.account.get(account).balance,
      entries: sql.entries.all(account),
      syncedAt: clock(),
    };
  }

  function preview(account, body) {
    const destination = body?.payee;
    const paise = typeof body?.amount === 'string' ? amountToPaise(body.amount) : null;
    if (typeof destination !== 'string' || !Object.hasOwn(payees, destination) || !paise) return result(400, 'invalidPayment');
    const id = randomUUID();
    const now = clock();
    const expires = now + previewLifetime;
    return transaction(db, () => {
      if (sql.account.get(account).balance < paise) return result(409, 'notEnough');
      sql.clearExpired.run(account, now);
      sql.addPayment.run(id, account, destination, paise, expires, 'review');
      return { id, payee: destination, paise, expires };
    });
  }

  function review(account, id, body) {
    const method = body?.method;
    if (body?.accepted !== true || !['tap', 'voice'].includes(method)) return result(400, 'reviewRequired');
    return transaction(db, () => {
      const payment = sql.getPayment.get(account, id);
      if (!payment || payment.expires <= clock()) return result(410, 'expired');
      if (payment.stage !== 'review') return result(409, 'reviewRequired');
      const code = String(randomInt(100_000, 1_000_000));
      const expires = clock() + codeLifetime;
      sql.issue.run(digest(id, code), expires, method, id);
      return { code, expires };
    });
  }

  function confirm(account, id, body) {
    const code = body?.code;
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return result(400, 'invalidCode');
    return transaction(db, () => {
      const payment = sql.getPayment.get(account, id);
      if (!payment) return result(410, 'expired');
      const receipt = { id, payee: payment.payee, paise: payment.paise };
      if (payment.stage === 'posted') return { receipt, bank: snapshot(account) };
      if (payment.expires <= clock() || payment.tries >= 3) return result(410, 'expired');
      if (payment.stage !== 'code') return result(409, 'reviewRequired');
      if (payment.demo_code !== digest(id, code)) {
        sql.wrong.run(id);
        return result(payment.tries === 2 ? 410 : 400, payment.tries === 2 ? 'expired' : 'invalidCode');
      }
      if (!sql.debit.run(payment.paise, account, payment.paise).changes) return result(409, 'notEnough');
      sql.entry.run(id, account, payees[payment.payee].kind, payment.payee, -payment.paise, clock());
      sql.finish.run(id);
      return { receipt, bank: snapshot(account) };
    });
  }

  return { open, snapshot, preview, review, confirm };
}

export function demoSession(bank, request, response) {
  const cookie = /(?:^|;\s*)jansathi_demo=([a-f0-9-]+)(?=;|$)/u.exec(request.get('cookie') ?? '')?.[1];
  const id = bank.open(cookie);
  if (cookie !== id) response.cookie('jansathi_demo', id, {
    maxAge: 365 * 86_400_000, sameSite: 'strict', httpOnly: true, secure: request.secure, path: '/api',
  });
  return id;
}

export function mountBank(app, bank, parseJson) {
  const session = (request, response) => demoSession(bank, request, response);
  const send = (response, output) => response.status(output.status ?? 200).json(output);
  app.get('/api/bank', (request, response) => send(response, bank.snapshot(session(request, response))));
  app.post('/api/bank/payments', parseJson, (request, response) =>
    send(response, bank.preview(session(request, response), request.body)));
  app.post('/api/bank/payments/:id/review', parseJson, (request, response) =>
    send(response, bank.review(session(request, response), request.params.id, request.body)));
  app.post('/api/bank/payments/:id/confirm', parseJson, (request, response) =>
    send(response, bank.confirm(session(request, response), request.params.id, request.body)));
}
