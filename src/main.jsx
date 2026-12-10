import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, ArrowUp, ArrowUpRight, AudioLines, ChartNoAxesCombined, ChevronDown, CircleHelp,
  HandHelping, Landmark, Languages, MessageCircle, Mic, Plus, ScanLine, ShieldCheck, Sprout, Square, Volume2, Wallet, X,
} from 'lucide-react';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/noto-sans-devanagari';
import { sources, topics } from '../shared/guides.js';
import { hasLanguage, languages } from '../shared/languages.js';
import { copy } from './copy.js';
import { useVoice } from './useVoice.js';
import { BankDialog, bankLabel } from './BankDialog.jsx';
import { GrowthDialog, growthLabel } from './GrowthDialog.jsx';
import { LearningDialog, learningLabel } from './LearningDialog.jsx';
import { StaffDialog } from './StaffDialog.jsx';
import { SupportDialog, supportLabel } from './SupportDialog.jsx';
import { Glass } from './ToolDialog.jsx';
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

function VoiceMark({ className = '' }) {
  return <span className={`voice-mark ${className}`} aria-hidden="true"><AudioLines /></span>;
}

function Help({ dialogRef, t, language, onTool }) {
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
        <button className="tool-text" type="button" onClick={() => {
          dialogRef.current.close();
          onTool({ type: 'learning', view: 'quiz' });
        }}>{learningLabel(language, 'quiz')}</button>
        <div className="tool-actions help-desk">
          <button className="tool-secondary" type="button" onClick={() => {
            dialogRef.current.close();
            onTool({ type: 'support' });
          }}>{supportLabel(language)}</button>
          <button className="tool-text" type="button" onClick={() => {
            dialogRef.current.close();
            onTool({ type: 'staff' });
          }}>Staff workspace</button>
        </div>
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

function Message({ message, t, onListen, playing, loading, micBusy, onTool }) {
  const assistant = message.role === 'assistant';
  const action = message.action;
  const toolButtons = {
    bank: [Wallet, bankLabel],
    growth: [ChartNoAxesCombined, growthLabel],
    learning: [Sprout, learningLabel],
    support: [HandHelping, supportLabel],
  };
  const [ToolIcon, toolLabel] = toolButtons[action?.type] ?? [];
  return (
    <article className={`turn ${assistant ? 'assistant-turn' : 'user-turn'}`} lang={languages[message.language].locale}>
      {assistant && <VoiceMark className="turn-mark" />}
      <div className="turn-body">
        <div className="bubble">{message.content}</div>
        {ToolIcon && (
          <button type="button" className="message-tool" onClick={() => onTool(action)} disabled={micBusy}>
            <ToolIcon size={17} aria-hidden="true" /> {toolLabel(message.language, action.view)}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
        {assistant && (
          <button type="button" className="listen" disabled={micBusy} onClick={onListen}>
            {playing || loading ? <Square size={14} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            {playing || loading ? t.stopAudio : t.listen}
            {loading && <span className="sr-only"> {t.loadingAudio}</span>}
          </button>
        )}
        {!!message.sources?.length && (
          <div className="source-list" role="group" aria-label={t.sources}>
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
  const [tool, setTool] = useState(null);
  const active = useRef(null);
  const dialog = useRef(null);
  const chatPanel = useRef(null);
  const conversation = useRef(null);
  const audioFile = useRef(null);
  const t = copy[language];
  const voice = useVoice(text => {
    setDraft(current => [current.trim(), text].filter(Boolean).join(' ').slice(0, 600));
  });
  const micBusy = Boolean(voice.capture);
  const recording = voice.capture === 'recording';
  const micLabel = recording ? t.stopMic : t.mic;
  const MicIcon = recording ? Square : Mic;
  const voiceStatus = { starting: 'micStarting', recording: 'recording', transcribing: 'transcribing' };
  const micNotice = voiceStatus[voice.capture] ?? voice.notice;
  const showAudioFile = window.AudioContext && (
    (micNotice?.startsWith('mic') && micNotice !== 'micStarting') ||
    ['invalidAudioFile', 'speechFailed'].includes(micNotice)
  );

  useEffect(() => {
    document.documentElement.lang = languages[language].locale;
    try { localStorage.setItem('jansathi-language', language); } catch { /* Storage is optional. */ }
  }, [language]);

  useEffect(() => {
    const log = conversation.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, pending, failed]);

  async function send(content, topic) {
    const question = content.trim();
    if (active.current || micBusy || !question) return;
    voice.stopPlayback();
    voice.setNotice(null);
    const controller = new AbortController();
    active.current = controller;
    const previous = failed ? messages.slice(0, -1) : messages;
    const turns = [...previous, { role: 'user', content: question, language }];
    setMessages(turns);
    if (topic && window.matchMedia('(max-width: 740px)').matches) {
      chatPanel.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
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
      const { text, sources, action } = await result.json();
      if (active.current === controller) {
        setMessages(current => [...current, { role: 'assistant', content: text, language, sources, action }]);
        if (action?.type === 'growth') openTool(action);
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
    voice.clear();
  }

  function openTool(action) {
    voice.clear();
    setTool(action);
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
            <select aria-label={t.language} value={language} onChange={event => {
              voice.clear();
              setLanguage(event.target.value);
            }}>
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
        <Glass as="section" className="intro-card" aria-labelledby="intro-title">
          <div className="intro-content">
            <h1 id="intro-title">{t.headline[0]}<br /><span>{t.headline[1]}</span></h1>
            <p>{t.intro}</p>
          </div>
        </Glass>

        <Glass as="section" ref={chatPanel} className="chat" aria-labelledby="chat-title">
          <div className="chat-header">
            <span className="chat-icon"><MessageCircle size={20} aria-hidden="true" /></span>
            <h2 id="chat-title">{t.assistant}</h2>
            {!!messages.length && <button className="new-chat" type="button" onClick={reset}><Plus size={17} /> {t.reset}</button>}
          </div>

          {messages.length ? (
            <div ref={conversation} className="conversation" role="log" aria-labelledby="chat-title" aria-relevant="additions">
              {messages.map((message, index) => (
                <Message key={index} message={message} t={copy[message.language]} micBusy={micBusy} onTool={openTool}
                  onListen={() => voice.play(index, message.content, message.language)}
                  playing={voice.playback?.id === index && voice.playback.phase === 'playing'}
                  loading={voice.playback?.id === index && voice.playback.phase === 'loading'} />
              ))}
              {pending && <div className="waiting"><span className="waiting-dot" />{t.waiting}</div>}
              {failed && (
                <div className="chat-error" role="alert">
                  <span>{t.chatFailed}</span>
                  <button type="button" onClick={() => send(failed.content, failed.topic)}>{t.retry}</button>
                </div>
              )}
            </div>
          ) : (
            <div className="welcome">
              <VoiceMark className="welcome-mark" />
              <h3>{t.greeting}</h3>
              <p>{t.prompt}</p>
              <button type="button" className={`voice-action ${recording ? 'is-recording' : ''}`}
                onClick={() => voice.record(language)} disabled={micBusy && !recording}>
                <MicIcon size={21} aria-hidden="true" />{micLabel}
              </button>
            </div>
          )}

          <div className="chat-bottom">
            <div className="voice-status" role="status">
              {micNotice && <span>{t[micNotice]}</span>}
            </div>
            {showAudioFile && (
              <div className="audio-file">
                <button type="button" onClick={() => audioFile.current.click()}>{t.audioFile}</button>
                <input ref={audioFile} type="file" accept="audio/*,.webm" hidden
                  onChange={event => {
                    voice.useAudioFile(event.target.files?.[0], language);
                    event.target.value = '';
                  }} />
              </div>
            )}
            <form className="composer" onSubmit={event => { event.preventDefault(); send(draft); }}>
              {!!messages.length && (
                <button type="button" className={`composer-mic ${recording ? 'is-recording' : ''}`}
                  onClick={() => voice.record(language)} disabled={pending || (micBusy && !recording)}
                  aria-label={micLabel} title={micLabel}>
                  <MicIcon size={20} aria-hidden="true" />
                </button>
              )}
              <textarea aria-label={t.placeholder} placeholder={t.placeholder} rows={1}
                maxLength={600} value={draft} readOnly={micBusy} onChange={event => setDraft(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                    event.preventDefault();
                    event.currentTarget.form.requestSubmit();
                  }
                }} />
              <button className="send" type="submit" disabled={!draft.trim() || pending || micBusy} aria-label={t.send} title={t.send}>
                <ArrowUp size={22} aria-hidden="true" />
              </button>
            </form>
            <p className="safety"><ShieldCheck size={16} aria-hidden="true" />{t.safety}</p>
          </div>
        </Glass>
        <section className="topics" aria-labelledby="topics-title">
          <h2 id="topics-title">{t.explore}</h2>
          <div className="topic-list">
            <Glass as="button" type="button" className="topic-card topic-bank" disabled={micBusy}
              onClick={() => openTool({ type: 'bank', view: 'balance' })}>
              <span className="topic-icon"><Wallet size={20} aria-hidden="true" /></span>
              <span>{bankLabel(language)}</span>
              <ArrowRight className="topic-arrow" size={16} aria-hidden="true" />
            </Glass>
            <Glass as="button" type="button" className="topic-card topic-growth" disabled={micBusy}
              onClick={() => openTool({ type: 'growth' })}>
              <span className="topic-icon"><ChartNoAxesCombined size={20} aria-hidden="true" /></span>
              <span>{growthLabel(language)}</span>
              <ArrowRight className="topic-arrow" size={16} aria-hidden="true" />
            </Glass>
            {topics.map(topic => {
              const Icon = topicIcons[topic];
              return (
                <Glass as="button" type="button" className={`topic-card topic-${topic}`} key={topic}
                    disabled={pending || micBusy} onClick={() => topic === 'schemes'
                      ? openTool({ type: 'learning', view: 'schemes' }) : send(t.topic[topic][1], topic)}>
                  <span className="topic-icon"><Icon size={20} aria-hidden="true" /></span>
                  <span>{t.topic[topic][0]}</span>
                  <ArrowRight className="topic-arrow" size={16} aria-hidden="true" />
                </Glass>
              );
            })}
          </div>
        </section>
      </main>
      <Help dialogRef={dialog} t={t} language={language} onTool={openTool} />
      {tool?.type === 'bank' && <BankDialog action={tool} language={language} onClose={() => setTool(null)}
        onGrowth={balance => openTool({ type: 'growth', principal: String(balance / 100) })} growthLabel={growthLabel(language)} />}
      {tool?.type === 'growth' && <GrowthDialog action={tool} language={language} onClose={() => setTool(null)} />}
      {tool?.type === 'learning' && <LearningDialog action={tool} language={language} onClose={() => setTool(null)} />}
      {tool?.type === 'support' && <SupportDialog language={language} onClose={() => setTool(null)} />}
      {tool?.type === 'staff' && <StaffDialog language={language} onClose={() => setTool(null)} />}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
