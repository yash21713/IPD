import express from 'express';
import { fileURLToPath } from 'node:url';
import { answerChat, readChat } from './chat.js';
import { readWave, transcribe } from './speech.js';
import { synthesize } from './voices.js';
import { maxWaveBytes } from '../shared/audio.js';
import { hasLanguage } from '../shared/languages.js';
import { createBank, mountBank } from './bank.js';
import { openDatabase } from './database.js';
import { createKnowledge } from './knowledge.js';
import { mountStaff } from './staff.js';

const app = express();
app.disable('x-powered-by');
app.use('/api', (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_request, response) => response.json({ ok: true }));
const db = openDatabase();
const bank = createBank(db);
const knowledge = createKnowledge(db);
mountBank(app, bank, express.json({ limit: '8kb' }));
mountStaff(app, { db, bank, knowledge, json: express.json({ limit: '96kb' }), pdf: express.raw({ type: 'application/pdf', limit: '4mb' }) });

app.post('/api/chat', express.json({ limit: '80kb' }), async (request, response) => {
  const chat = readChat(request.body);
  if (!chat) return response.status(400).json({ error: 'invalidChat' });
  const controller = new AbortController();
  response.on('close', () => controller.abort());
  const documents = knowledge.retrieve(chat.messages.at(-1).content, chat.language);
  const answer = await answerChat(chat, controller.signal, documents);
  if (controller.signal.aborted) return;
  return answer ? response.json(answer) : response.status(503).json({ error: 'unavailable' });
});

app.post('/api/transcribe', express.raw({ type: 'audio/wav', limit: maxWaveBytes, inflate: false }), async (request, response) => {
  const { language } = request.query;
  if (!hasLanguage(language)) return response.status(400).json({ error: 'invalidLanguage' });
  const issue = readWave(request.body);
  if (issue) return response.status(issue === 'noSpeech' ? 422 : 400).json({ error: issue });

  const controller = new AbortController();
  response.on('close', () => controller.abort());
  const { text, error, status } = await transcribe(request.body, language, controller.signal);
  if (controller.signal.aborted) return;
  return status ? response.status(status).json({ error }) : response.json({ text });
});

app.post('/api/speak', express.json({ limit: '16kb' }), async (request, response) => {
  const { text, language } = request.body ?? {};
  if (!hasLanguage(language) || typeof text !== 'string' || !text.trim() || text.length > 1800 || text.includes('\0')) {
    return response.status(400).json({ error: 'invalidSpeech' });
  }
  const controller = new AbortController();
  response.on('close', () => controller.abort());
  const audio = await synthesize(text.trim(), language, controller.signal);
  if (controller.signal.aborted) return;
  return audio ? response.type('audio/wav').send(audio) : response.status(503).json({ error: 'audioUnavailable' });
});

app.use(express.static(fileURLToPath(new URL('../dist', import.meta.url))));

app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error);
  const status = [400, 413, 415].includes(error.status) ? error.status : 500;
  return response.status(status).json({ error: status === 500 ? 'unavailable' : 'invalidRequest' });
});

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
app.listen(port, host, () => console.log(`JanSathi is running at http://${host}:${port}`));
