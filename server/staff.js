import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoSession } from './bank.js';
import { hasLanguage } from '../shared/languages.js';

const phases = ['open', 'working', 'resolved'];
const staffCookie = 'jansathi_staff';
const options = { httpOnly: true, sameSite: 'strict', path: '/api/staff' };
const sessionTime = 8 * 60 * 60_000;
const hash = text => createHash('sha256').update(text).digest();

function localStaffCode() {
  if (process.env.JANSATHI_STAFF_CODE) return process.env.JANSATHI_STAFF_CODE;
  const path = fileURLToPath(new URL('../.runtime/staff-code.txt', import.meta.url));
  mkdirSync(dirname(path), { recursive: true });
  try {
    writeFileSync(path, randomBytes(12).toString('base64url') + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  return readFileSync(path, 'utf8').trim();
}

export function safeMessage(text) {
  return typeof text === 'string' ? text.trim().slice(0, 900)
    .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b[A-Z]{5}\d{4}[A-Z]\b|\d(?:[\s-]?\d){7,}/giu, '[hidden]')
    .replace(/((?:\b(?:otp|pin)\b|ओटीपी|पिन)\s*(?:is|है|आहे|[:=])?\s*)[0-9०-९]{4,8}/giu, '$1[hidden]') : '';
}

export function supportStore(db) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS support (id TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), ' +
    'message TEXT NOT NULL, language TEXT NOT NULL, phase TEXT NOT NULL, reply TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);' +
    'CREATE INDEX IF NOT EXISTS support_account ON support(account,created DESC);'
  );
  const mine = db.prepare('SELECT id,message,language,phase,reply,created,updated FROM support WHERE account=? ORDER BY created DESC LIMIT 30');
  const queue = db.prepare("SELECT id,message,language,phase,reply,created,updated FROM support ORDER BY phase='resolved',updated DESC LIMIT 150");
  const add = db.prepare("INSERT INTO support VALUES (?,?,?,?,'open','',?,?)");
  const update = db.prepare('UPDATE support SET phase=?,reply=?,updated=? WHERE id=?');
  return {
    mine: account => mine.all(account),
    queue: () => queue.all(),
    create(account, body) {
      const { language } = body ?? {};
      const message = safeMessage(body?.message);
      if (!message || !hasLanguage(language)) return null;
      const id = randomUUID();
      const now = Date.now();
      add.run(id, account, message, language, now, now);
      return id;
    },
    update(id, body) {
      const { phase, reply } = body ?? {};
      if (!phases.includes(phase) || typeof reply !== 'string' || reply.length > 900) return false;
      return !!update.run(phase, safeMessage(reply), Date.now(), id).changes;
    },
  };
}

export function mountStaff(app, { db, bank, knowledge, json, pdf }) {
  const support = supportStore(db);
  const staffHash = hash(localStaffCode());
  const sessions = new Map();
  const attempts = new Map();
  let extracting = false;
  const owner = (request, response) => demoSession(bank, request, response);
  const error = (response, status, message) => response.status(status).json({ error: message });
  const token = request => /(?:^|;\s*)jansathi_staff=([a-zA-Z0-9_-]+)(?=;|$)/u.exec(request.get('cookie') ?? '')?.[1];

  app.get('/api/support', (request, response) => response.json(support.mine(owner(request, response))));
  app.post('/api/support', json, (request, response) => {
    const id = support.create(owner(request, response), request.body);
    return id ? response.status(201).json({ id }) : error(response, 400, 'invalid');
  });
  app.post('/api/staff/login', json, (request, response) => {
    const code = request.body?.code;
    if (typeof code !== 'string' || code.length > 150) return error(response, 400, 'invalid');
    const now = Date.now();
    for (const [ip, entry] of attempts) if (entry.until <= now) attempts.delete(ip);
    const ip = request.ip;
    const entry = attempts.get(ip);
    if (entry?.count >= 6 || (!entry && attempts.size >= 300)) return error(response, 429, 'wait');
    if (!timingSafeEqual(hash(code.trim()), staffHash)) {
      attempts.set(ip, { count: (entry?.count ?? 0) + 1, until: entry?.until ?? now + 120_000 });
      return error(response, 401, 'invalid');
    }
    attempts.delete(ip);
    for (const [key, expires] of sessions) if (expires <= now) sessions.delete(key);
    const session = randomBytes(32).toString('base64url');
    sessions.set(session, now + sessionTime);
    response.cookie(staffCookie, session, { ...options, secure: request.secure, maxAge: sessionTime });
    return response.json({ ok: true });
  });
  app.use('/api/staff', (request, response, next) => {
    if ((sessions.get(token(request)) ?? 0) <= Date.now()) return error(response, 401, 'signIn');
    return next();
  });
  app.post('/api/staff/logout', (request, response) => {
    sessions.delete(token(request));
    response.clearCookie(staffCookie, { ...options, secure: request.secure });
    return response.json({ ok: true });
  });
  app.get('/api/staff/tickets', (_request, response) => response.json(support.queue()));
  app.patch('/api/staff/tickets/:id', json, (request, response) =>
    support.update(request.params.id, request.body) ? response.json({ ok: true }) : error(response, 400, 'invalid'));
  app.get('/api/staff/documents', (_request, response) => response.json(knowledge.list()));
  app.put('/api/staff/documents', json, (request, response) => {
    const id = knowledge.save(request.body);
    return id ? response.json({ id }) : error(response, 400, 'invalid');
  });
  app.delete('/api/staff/documents/:id', (request, response) =>
    knowledge.remove(request.params.id) ? response.json({ ok: true }) : error(response, 404, 'invalid'));
  app.post('/api/staff/extract', pdf, async (request, response) => {
    const bytes = request.body;
    if (!Buffer.isBuffer(bytes) || bytes.subarray(0, 5).toString() !== '%PDF-') return error(response, 400, 'pdf');
    if (extracting) return error(response, 429, 'wait');
    extracting = true;
    let parser;
    try {
      const { PDFParse } = await import('pdf-parse');
      parser = new PDFParse({ data: new Uint8Array(bytes), isEvalSupported: false });
      const { text } = await parser.getText({ first: 10 });
      if (!text.trim()) return error(response, 422, 'pdf');
      return response.json({ text: text.trim().slice(0, 24_000) });
    } catch {
      return error(response, 422, 'pdf');
    } finally {
      await parser?.destroy().catch(() => {});
      extracting = false;
    }
  });
}
