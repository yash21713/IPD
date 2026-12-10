import { randomUUID } from 'node:crypto';
import { hasLanguage } from '../shared/languages.js';
import { transaction } from './database.js';

const kinds = ['circular', 'scheme', 'lesson', 'glossary'];
const stop = new Set(['the', 'what', 'does', 'how', 'are', 'can', 'tell', 'about', 'explain', 'for', 'this', 'with', 'which', 'please',
  'का', 'के', 'की', 'में', 'क्या', 'कसे', 'काय', 'आहे', 'आणि']);

export function createKnowledge(db) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS documents (id TEXT PRIMARY KEY, title TEXT NOT NULL, url TEXT NOT NULL, ' +
    'language TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, updated INTEGER NOT NULL, published INTEGER NOT NULL DEFAULT 1);' +
    "CREATE VIRTUAL TABLE IF NOT EXISTS document_text USING fts5(document_id UNINDEXED, title, excerpt, tokenize='unicode61');"
  );
  const query = db.prepare(
    "SELECT d.title, d.url, snippet(document_text, 2, '', '', ' … ', 60) AS excerpt " +
    "FROM document_text JOIN documents d ON d.id=document_text.document_id " +
    "WHERE document_text MATCH ? AND (d.language=? OR d.language='en') ORDER BY bm25(document_text, 0, 3, 1) LIMIT 3"
  );
  const all = db.prepare('SELECT * FROM documents ORDER BY updated DESC LIMIT 150');
  const find = db.prepare('SELECT id FROM documents WHERE id=?');
  const upsert = db.prepare('INSERT INTO documents (id,title,url,language,kind,text,updated) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET ' +
    'title=excluded.title,url=excluded.url,language=excluded.language,kind=excluded.kind,text=excluded.text,updated=excluded.updated,published=1');
  const removeIndex = db.prepare('DELETE FROM document_text WHERE document_id=?');
  const index = db.prepare('INSERT INTO document_text VALUES (?,?,?)');
  const unpublish = db.prepare('UPDATE documents SET published=0 WHERE id=?');

  function save(body) {
    const { id, url, language, kind } = body ?? {};
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    let source;
    if (typeof url !== 'string') return null;
    try { source = new URL(url); } catch { return null; }
    if ((id && (typeof id !== 'string' || !find.get(id))) || source.protocol !== 'https:' ||
        source.username || source.password || url.length > 1400 ||
        !hasLanguage(language) || !kinds.includes(kind) || !title || title.length > 120 || text.length < 25 || text.length > 24_000) return null;
    const key = id || randomUUID();
    transaction(db, () => {
      upsert.run(key, title, source.href, language, kind, text, Date.now());
      removeIndex.run(key);
      index.run(key, title, text);
    });
    return key;
  }
  function retrieve(question, language) {
    const terms = [...new Set(question.toLowerCase().match(/[\p{L}\p{M}\p{N}]{2,35}/gu) ?? [])]
      .filter(term => !stop.has(term) && !/^\d+$/.test(term)).slice(0, 14);
    if (!terms.length) return [];
    return query.all(terms.map(term => '"' + term + '"').join(' OR '), language)
      .map((item, position) => ({ ...item, id: 'doc' + (position + 1) }));
  }
  function remove(id) {
    return transaction(db, () => {
      removeIndex.run(id);
      return !!unpublish.run(id).changes;
    });
  }
  return { list: () => all.all(), save, retrieve, remove };
}
