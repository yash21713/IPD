import { useEffect, useState } from 'react';
import { copy } from './copy.js';
import { ToolDialog } from './ToolDialog.jsx';

const labels = {
  en: {
    title: 'Ask demo staff', intro: 'Leave a question for the local demo staff. Keep your account numbers, PIN and OTP private.',
    message: 'Your question', send: 'Send request', sent: 'Request sent.', reload: 'Refresh replies',
    open: 'Open', working: 'In progress', resolved: 'Resolved', noReply: 'Waiting for a reply.', error: 'The demo help desk is unavailable right now.',
  },
  hi: {
    title: 'डेमो कर्मचारी से पूछें', intro: 'डेमो कर्मचारी के लिए सवाल छोड़ें। खाता नंबर, पिन और ओटीपी साझा न करें।',
    message: 'आपका सवाल', send: 'अनुरोध भेजें', sent: 'अनुरोध भेजा गया।', reload: 'जवाब फिर देखें',
    open: 'खुला', working: 'काम जारी', resolved: 'हल हो गया', noReply: 'जवाब का इंतज़ार है।', error: 'डेमो सहायता अभी उपलब्ध नहीं है।',
  },
  mr: {
    title: 'डेमो कर्मचाऱ्याला विचारा', intro: 'डेमो कर्मचाऱ्यासाठी प्रश्न लिहा. खाते क्रमांक, पिन आणि ओटीपी शेअर करू नका.',
    message: 'तुमचा प्रश्न', send: 'विनंती पाठवा', sent: 'विनंती पाठवली.', reload: 'उत्तरे पुन्हा पाहा',
    open: 'प्रलंबित', working: 'काम सुरू', resolved: 'सोडवले', noReply: 'उत्तराची वाट पाहत आहे.', error: 'डेमो मदत सध्या उपलब्ध नाही.',
  },
};

export function supportLabel(language) {
  return (labels[language] ?? labels.en).title;
}

export async function jsonRequest(path, { method = 'GET', data, signal } = {}) {
  const response = await fetch(path, {
    method, signal,
    ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  });
  const output = await response.json();
  if (!response.ok) throw new Error(output.error ?? 'unavailable');
  return output;
}

export function SupportDialog({ language, onClose }) {
  const t = labels[language] ?? labels.en;
  const [tickets, setTickets] = useState([]);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh(signal) {
    try {
      setTickets(await jsonRequest('/api/support', { signal }));
    } catch {
      if (!signal?.aborted) setStatus('error');
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    const timer = setInterval(() => refresh(controller.signal), 12_000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);
  return (
    <ToolDialog title={t.title} closeLabel={copy[language].close} onClose={onClose}>
      <p className="tool-note">{t.intro}</p>
      <form className="tool-form" onSubmit={async event => {
        event.preventDefault();
        setBusy(true);
        setStatus('');
        try {
          await jsonRequest('/api/support', { method: 'POST', data: { message, language } });
          setMessage('');
          setStatus('sent');
          await refresh();
        } catch { setStatus('error'); } finally { setBusy(false); }
      }}>
        <label>{t.message}<textarea required rows={3} maxLength={900} value={message} onChange={event => setMessage(event.target.value)} /></label>
        <div className="tool-actions">
          <button className="tool-primary" type="submit" disabled={busy || !message.trim()}>{t.send}</button>
          <button className="tool-secondary" type="button" disabled={busy} onClick={() => { setStatus(''); refresh(); }}>{t.reload}</button>
        </div>
      </form>
      {status && <p className={status === 'error' ? 'tool-error' : 'tool-note'} role="status">{t[status]}</p>}
      {!!tickets.length && (
        <div className="scheme-list ticket-list">
          {tickets.map(ticket => (
            <article className="scheme-card" key={ticket.id}>
              <strong>{t[ticket.phase]}</strong>
              <p>{ticket.message}</p>
              <p className="tool-note">{ticket.reply || t.noReply}</p>
            </article>
          ))}
        </div>
      )}
    </ToolDialog>
  );
}
