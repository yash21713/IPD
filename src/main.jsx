import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, ArrowUp, ArrowUpRight, AudioLines, ChevronDown, CircleHelp,
  Landmark, Languages, MessageCircle, Plus, ScanLine, ShieldCheck, Sprout, X,
} from 'lucide-react';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/noto-sans-devanagari';
import { sources, topics } from '../shared/guides.js';
import { hasLanguage, languages } from '../shared/languages.js';
import { copy } from './copy.js';
import './style.css';

const topicIcons = { account: Landmark, upi: ScanLine, schemes: Sprout, safety: ShieldCheck };

function initialLanguage() {
  try {
    const saved = localStorage.getItem('jansathi-language');
    if (hasLanguage(saved)) return saved;
  } catch { /* Language selection still works without storage. */ }
  const primary = navigator.language.split('-')[0];
  return hasLanguage(primary) ? primary : 'en';
}

function Glass({ as: Tag = 'div', className = '', ...props }) {
  function light(event) {
    if (event.pointerType === 'touch') return;
    const panel = event.currentTarget;
    const bounds = panel.getBoundingClientRect();
    panel.style.setProperty('--light-x', `${event.clientX - bounds.left}px`);
    panel.style.setProperty('--light-y', `${event.clientY - bounds.top}px`);
  }

  return <Tag className={`glass ${className}`} onPointerMove={light} {...props} />;
}

function VoiceMark({ className = '' }) {
  return <span className={`voice-mark ${className}`} aria-hidden="true"><AudioLines /></span>;
}

function Help({ dialogRef, t }) {
  return (
    <dialog ref={dialogRef} aria-labelledby="help-title" onClick={event => {
      if (event.target === event.currentTarget) dialogRef.current.close();
    }}>
      <Glass className="help-dialog">
        <div className="help-heading">
          <h2 id="help-title">{t.help}</h2>
          <button type="button" className="icon-button" aria-label={t.close} onClick={() => dialogRef.current.close()}>
            <X size={21} />
          </button>
        </div>
        <p>{t.helpIntro}</p>
        <p>{t.bankHelp}</p>
        <div className="help-urgent">
          <strong>{t.fraudHelp}</strong>
          <div className="help-links">
            <a href="tel:1930">{t.call}</a>
            <a href={sources.fraud.url} target="_blank" rel="noreferrer">{t.report} <ArrowUpRight size={15} /></a>
          </div>
        </div>
      </Glass>
    </dialog>
  );
}

function Message({ message, t }) {
  const assistant = message.role === 'assistant';
  return (
    <article className={`turn ${assistant ? 'assistant-turn' : 'user-turn'}`} lang={languages[message.language].locale}>
      {assistant && <VoiceMark className="turn-mark" />}
      <div className="turn-body">
        <div className="bubble">{message.content}</div>
        {!!message.sources?.length && (
          <div className="source-list" aria-label={t.sources}>
            {message.sources.map(source => (
              <a key={source.url} href={source.url} target="_blank" rel="noreferrer" lang="en">
                {source.title}<ArrowUpRight size={13} />
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(null);
  const active = useRef(null);
  const dialog = useRef(null);
  const input = useRef(null);
  const bottom = useRef(null);
  const t = copy[language];

  useEffect(() => {
    document.documentElement.lang = languages[language].locale;
    try { localStorage.setItem('jansathi-language', language); } catch { /* Storage is optional. */ }
  }, [language]);

  useEffect(() => {
    if (messages.length) bottom.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [messages, pending, failed]);

  async function send(content, topic) {
    const question = content.trim();
    if (active.current || !question) return;
    const controller = new AbortController();
    active.current = controller;
    const previous = failed ? messages.slice(0, -1) : messages;
    const turns = [...previous, { role: 'user', content: question, language }];
    setMessages(turns);
    if (!topic) setDraft('');
    setPending(true);
    setFailed(null);
    try {
      const result = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          language, topic,
          messages: turns.slice(-11).map(({ role, content }) => ({ role, content })),
        }),
      });
      if (!result.ok) throw new Error('Chat unavailable');
      const { text, sources } = await result.json();
      if (active.current === controller) {
        setMessages(current => [...current, { role: 'assistant', content: text, language, sources }]);
      }
    } catch {
      if (active.current === controller) setFailed({ content: question, topic });
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }

  function reset() {
    active.current?.abort();
    active.current = null;
    setMessages([]);
    setDraft('');
    setPending(false);
    setFailed(null);
  }

  return (
    <div className="layout">
      <header className="site-header">
        <div className="brand">
          <VoiceMark />
          <span className="wordmark">Jan<span>Sathi</span></span>
        </div>
        <p className="tagline">{t.tagline}</p>
        <div className="header-actions">
          <Glass as="label" className="language-select">
            <Languages size={19} aria-hidden="true" />
            <select aria-label={t.language} value={language} onChange={event => setLanguage(event.target.value)}>
              {Object.entries(languages).map(([id, details]) => <option key={id} value={id} lang={details.locale}>{details.name}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </Glass>
          <Glass as="button" type="button" className="help-button" aria-label={t.help} onClick={() => dialog.current.showModal()}>
            <CircleHelp size={19} aria-hidden="true" /><span>{t.help}</span>
          </Glass>
        </div>
      </header>

      <main className="workspace">
        <aside className="sidebar">
          <Glass as="section" className="intro-card" aria-labelledby="intro-title">
            <div className="intro-content">
              <h1 id="intro-title">{t.headline[0]}<br /><span>{t.headline[1]}</span></h1>
              <p>{t.intro}</p>
            </div>
          </Glass>
          <section className="topics" aria-labelledby="topics-title">
            <h2 id="topics-title">{t.explore}</h2>
            <div className="topic-list">
              {topics.map((topic) => {
                const Icon = topicIcons[topic];
                return (
                  <Glass as="button" type="button" className={`topic-card topic-${topic}`} key={topic}
                    disabled={pending} onClick={() => send(t.topic[topic][1], topic)}>
                    <span className="topic-icon"><Icon size={20} aria-hidden="true" /></span>
                    <span>{t.topic[topic][0]}</span>
                    <ArrowRight className="topic-arrow" size={16} aria-hidden="true" />
                  </Glass>
                );
              })}
            </div>
          </section>
        </aside>

        <Glass as="section" className="chat" aria-labelledby="chat-title">
          <div className="chat-header">
            <span className="chat-icon"><MessageCircle size={20} aria-hidden="true" /></span>
            <h2 id="chat-title">{t.assistant}</h2>
            {!!messages.length && <button className="new-chat" type="button" onClick={reset}><Plus size={17} /> {t.reset}</button>}
          </div>

          {messages.length ? (
            <div className="conversation" role="log" aria-labelledby="chat-title" aria-relevant="additions">
              {messages.map((message, index) => <Message key={index} message={message} t={copy[message.language]} />)}
              {pending && <div className="waiting"><span className="waiting-dot" />{t.waiting}</div>}
              {failed && (
                <div className="chat-error" role="alert">
                  <span>{t.chatFailed}</span>
                  <button type="button" onClick={() => send(failed.content, failed.topic)}>{t.retry}</button>
                </div>
              )}
              <div ref={bottom} />
            </div>
          ) : (
            <div className="welcome">
              <VoiceMark className="welcome-mark" />
              <h3>{t.greeting}</h3>
              <p>{t.prompt}</p>
            </div>
          )}

          <div className="chat-bottom">
            <form className="composer" onSubmit={event => { event.preventDefault(); send(draft); }}>
              <textarea ref={input} aria-label={t.placeholder} placeholder={t.placeholder} rows={1}
                maxLength={600} value={draft} onChange={event => setDraft(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                    event.preventDefault();
                    event.currentTarget.form.requestSubmit();
                  }
                }} />
              <button className="send" type="submit" disabled={!draft.trim() || pending} aria-label={t.send} title={t.send}>
                <ArrowUp size={22} aria-hidden="true" />
              </button>
            </form>
            <p className="safety"><ShieldCheck size={16} aria-hidden="true" />{t.safety}</p>
          </div>
        </Glass>
      </main>
      <Help dialogRef={dialog} t={t} />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
