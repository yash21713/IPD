import express from 'express';
import { fileURLToPath } from 'node:url';
import { answerChat, readChat } from './chat.js';

const app = express();
app.disable('x-powered-by');
app.use('/api', (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_request, response) => response.json({ ok: true }));

app.post('/api/chat', express.json({ limit: '80kb' }), async (request, response) => {
  const chat = readChat(request.body);
  if (!chat) return response.status(400).json({ error: 'invalidChat' });
  const answer = await answerChat(chat);
  return answer ? response.json(answer) : response.status(503).json({ error: 'unavailable' });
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
