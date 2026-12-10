import { useEffect, useState } from 'react';
import { languages } from '../shared/languages.js';
import { copy } from './copy.js';
import { jsonRequest } from './SupportDialog.jsx';
import { ToolDialog } from './ToolDialog.jsx';

const phases = { open: 'Open', working: 'In progress', resolved: 'Resolved' };
const kinds = { circular: 'Banking circular', scheme: 'Scheme guide', lesson: 'Literacy lesson', glossary: 'Language glossary' };
const errors = {
  signIn: 'Sign in with the local staff code.',
  invalid: 'Check the code or the information you entered.',
  wait: 'Please wait before trying again.',
  pdf: 'Text couldn’t be read from that PDF. You can paste the relevant text instead.',
  unavailable: 'The workspace is temporarily unavailable.',
};
const blank = { title: '', url: '', language: 'en', kind: 'circular', text: '' };

function TicketEditor({ ticket, onSave, busy }) {
  const [phase, setPhase] = useState(ticket.phase);
  const [reply, setReply] = useState(ticket.reply);
  return (
    <form className="tool-form scheme-card" onSubmit={event => { event.preventDefault(); onSave(ticket.id, { phase, reply }); }}>
      <strong lang={languages[ticket.language]?.locale}>{ticket.message}</strong>
      <label>Status
        <select value={phase} onChange={event => setPhase(event.target.value)}>
          {Object.entries(phases).map(([key, value]) => <option value={key} key={key}>{value}</option>)}
        </select>
      </label>
      <label>Reply<textarea rows={2} maxLength={900} value={reply} onChange={event => setReply(event.target.value)} /></label>
      <button className="tool-primary" type="submit" disabled={busy}>Save response</button>
    </form>
  );
}

export function StaffDialog({ language, onClose }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [tab, setTab] = useState('requests');
  const [tickets, setTickets] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selected, select] = useState(null);
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [issue, setIssue] = useState('');
  const edit = (key, value) => setDraft(current => ({ ...current, [key]: value }));

  async function reload(signal) {
    const [requests, docs] = await Promise.all([
      jsonRequest('/api/staff/tickets', { signal }), jsonRequest('/api/staff/documents', { signal }),
    ]);
    setTickets(requests);
    setDocuments(docs);
    setLoggedIn(true);
  }
  useEffect(() => {
    const controller = new AbortController();
    reload(controller.signal).catch(failure => {
      if (!controller.signal.aborted && failure.message !== 'signIn') setIssue('unavailable');
    });
    return () => controller.abort();
  }, []);

  async function run(callback, message = '') {
    setBusy(true);
    setIssue('');
    setNotice('');
    try {
      await callback();
      setNotice(message);
    } catch (failure) {
      setIssue(errors[failure.message] ? failure.message : 'unavailable');
      if (failure.message === 'signIn') setLoggedIn(false);
    } finally { setBusy(false); }
  }

  async function extract(file) {
    if (!file) return;
    await run(async () => {
      const response = await fetch('/api/staff/extract', {
        method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file,
      });
      if (!response.ok) throw new Error(response.status === 401 ? 'signIn' : 'pdf');
      const content = await response.json();
      setDraft(current => ({ ...current, title: current.title || file.name.replace(/\.pdf$/i, '').slice(0, 120), text: content.text }));
    }, 'Text imported. Review it before publishing.');
  }

  return (
    <ToolDialog title="Staff workspace" closeLabel={copy[language].close} onClose={onClose}>
      {issue && <p className="tool-error" role="alert">{errors[issue]}</p>}
      {notice && <p className="tool-note" role="status">{notice}</p>}
      {!loggedIn ? (
        <form className="tool-form" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            await jsonRequest('/api/staff/login', { method: 'POST', data: { code: accessCode } });
            setAccessCode('');
            await reload();
          });
        }}>
          <label>Local staff code<input type="password" autoComplete="current-password" required value={accessCode} onChange={event => setAccessCode(event.target.value)} /></label>
          <button className="tool-primary" type="submit" disabled={busy}>Sign in</button>
        </form>
      ) : (
        <>
          <div className="tool-actions">
            <button className={tab === 'requests' ? 'tool-primary' : 'tool-secondary'} type="button" onClick={() => setTab('requests')}>Requests</button>
            <button className={tab === 'sources' ? 'tool-primary' : 'tool-secondary'} type="button" onClick={() => setTab('sources')}>Sources</button>
            <button className="tool-text" type="button" disabled={busy} onClick={() => run(() => reload())}>Refresh</button>
            <button className="tool-text" type="button" disabled={busy} onClick={() => run(async () => {
              await jsonRequest('/api/staff/logout', { method: 'POST' });
              setLoggedIn(false);
            })}>Sign out</button>
          </div>
          {tab === 'requests' ? (
            <div className="scheme-list ticket-list">
              {tickets.map(ticket => <TicketEditor key={ticket.id + ':' + ticket.updated} ticket={ticket} busy={busy}
                onSave={(id, data) => run(async () => {
                  await jsonRequest('/api/staff/tickets/' + id, { method: 'PATCH', data });
                  await reload();
                }, 'Response saved.')} />)}
              {!tickets.length && <p className="tool-note">No support requests yet.</p>}
            </div>
          ) : (
            <>
              <ul className="staff-sources">
                {documents.map(doc => (
                  <li key={doc.id}>
                    <span>{doc.title}{doc.published ? '' : ' (unpublished)'}</span>
                    <button className="tool-text" type="button" onClick={() => { select(doc.id); setDraft(doc); }}>Edit</button>
                    {!!doc.published && <button className="tool-text" type="button" disabled={busy} onClick={() => run(async () => {
                      await jsonRequest('/api/staff/documents/' + doc.id, { method: 'DELETE' });
                      await reload();
                    }, 'Source unpublished.')}>Unpublish</button>}
                  </li>
                ))}
              </ul>
              <form className="tool-form" onSubmit={event => {
                event.preventDefault();
                run(async () => {
                  await jsonRequest('/api/staff/documents', { method: 'PUT', data: { ...draft, id: selected } });
                  select(null);
                  setDraft(blank);
                  await reload();
                }, 'Source published to the assistant.');
              }}>
                <h3>{selected ? 'Edit source' : 'Add a source'}</h3>
                <label>Import PDF text<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={event => {
                  extract(event.target.files?.[0]);
                  event.target.value = '';
                }} /></label>
                <label>Title<input required maxLength={120} value={draft.title} onChange={event => edit('title', event.target.value)} /></label>
                <label>Official link<input type="url" required value={draft.url} onChange={event => edit('url', event.target.value)} /></label>
                <div className="tool-form growth-inputs">
                  <label>Category<select value={draft.kind} onChange={event => edit('kind', event.target.value)}>
                    {Object.entries(kinds).map(([key, value]) => <option value={key} key={key}>{value}</option>)}
                  </select></label>
                  <label>Language<select value={draft.language} onChange={event => edit('language', event.target.value)}>
                    {Object.entries(languages).map(([key, value]) => <option value={key} key={key}>{value.name}</option>)}
                  </select></label>
                </div>
                <label>Reference text<textarea required minLength={25} maxLength={24000} rows={6} value={draft.text} onChange={event => edit('text', event.target.value)} /></label>
                <div className="tool-actions">
                  <button className="tool-primary" type="submit" disabled={busy}>Publish source</button>
                  {selected && <button className="tool-secondary" type="button" onClick={() => { select(null); setDraft(blank); }}>New source</button>}
                </div>
              </form>
            </>
          )}
        </>
      )}
    </ToolDialog>
  );
}
