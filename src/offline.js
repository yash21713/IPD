const passbookKey = 'jansathi-demo-passbook';
const guideKey = 'jansathi-saved-guides';
const audioName = 'jansathi-guide-audio-v1';
const audioKey = (id, language) => '/saved-guide-audio/' + language + '/' + id;

function stored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function savePassbook(bank) {
  try { localStorage.setItem(passbookKey, JSON.stringify(bank)); } catch { /* Online banking still works. */ }
}

export function offlinePassbook() {
  const bank = stored(passbookKey, null);
  return bank?.account && Array.isArray(bank?.entries) ? { ...bank, offline: true } : null;
}

export function guideEntries(language) {
  const entries = stored(guideKey, []);
  return Array.isArray(entries) ? entries.filter(entry => entry.language === language) : [];
}

export async function guideAudio(id, language) {
  try {
    const response = await (await caches.open(audioName)).match(audioKey(id, language));
    return response ? await response.blob() : null;
  } catch {
    return null;
  }
}

export async function saveGuide(id, language, text) {
  const entries = stored(guideKey, []);
  const previous = Array.isArray(entries) ? entries.filter(entry => entry.id !== id || entry.language !== language) : [];
  localStorage.setItem(guideKey, JSON.stringify([...previous, { id, language }]));
  if (await guideAudio(id, language)) return true;
  try {
    const response = await fetch('/api/speak', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }), signal: AbortSignal.timeout(18_000),
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('audio/wav')) return false;
    await (await caches.open(audioName)).put(audioKey(id, language), response);
    return true;
  } catch {
    return false;
  }
}

export function printGuide(title, body, source, language) {
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.className = 'print-guide-frame';
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.documentElement.lang = language;
  doc.title = title;
  const style = doc.createElement('style');
  style.textContent = 'body{max-width:640px;margin:40px auto;padding:0 18px;font:18px/1.6 system-ui,sans-serif;color:#17362b}h1{line-height:1.24}a{overflow-wrap:anywhere}';
  doc.head.append(style);
  for (const [tag, content] of [['h1', title], ['p', body]]) {
    const element = doc.createElement(tag);
    element.textContent = content;
    doc.body.append(element);
  }
  const link = doc.createElement('a');
  link.href = source;
  link.textContent = source;
  doc.body.append(link);
  const page = frame.contentWindow;
  page.addEventListener('afterprint', () => frame.remove(), { once: true });
  page.focus();
  page.print();
}
