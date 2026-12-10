import { useState } from 'react';
import { ArrowUpRight, Volume2 } from 'lucide-react';
import { matchSchemes, quiz, schemes } from '../shared/learning.js';
import { languages } from '../shared/languages.js';
import { sources } from '../shared/guides.js';
import { copy } from './copy.js';
import { ToolDialog } from './ToolDialog.jsx';
import { useVoice } from './useVoice.js';
import { guideAudio, guideEntries, printGuide, saveGuide } from './offline.js';

const strings = {
  en: {
    schemes: 'Find schemes', quiz: 'Safety quiz', goal: 'What do you need help with?', all: 'See all',
    account: 'Open a bank account', farm: 'Farm support', retirement: 'Retirement', child: 'Save for a girl child',
    age: 'Age group', any: 'Any age', none: 'There’s no match in these guides. Check myScheme for other options.',
    eligibility: 'Check the official rules before applying.', official: 'Official details', listen: 'Listen',
    question: 'Question', yes: 'Correct.', retry: 'Here’s the safer choice.', next: 'Next question', results: 'See result',
    complete: 'Quiz complete', again: 'Try again', more: 'See more on myScheme',
    saved: 'Saved guides', save: 'Save offline', saving: 'Saving…', print: 'Print or save PDF',
    savedOk: 'Guide and audio saved.', savedText: 'Guide saved. Audio can be saved when playback is available.',
    saveFailed: 'This browser couldn’t save the guide.', noSaved: 'Save a guide to use it offline.',
  },
  hi: {
    schemes: 'योजनाएँ खोजें', quiz: 'सुरक्षा सवाल', goal: 'आपको किस चीज़ में मदद चाहिए?', all: 'सभी देखें',
    account: 'बैंक खाता खोलना', farm: 'खेती की मदद', retirement: 'बुढ़ापे की बचत', child: 'बेटी के लिए बचत',
    age: 'उम्र का समूह', any: 'कोई भी उम्र', none: 'इन गाइडों में मिलती योजना नहीं मिली। बाकी विकल्प मायस्कीम पर देखें।',
    eligibility: 'आवेदन से पहले सरकारी नियम जाँचें।', official: 'आधिकारिक जानकारी', listen: 'सुनें',
    question: 'सवाल', yes: 'सही जवाब।', retry: 'सुरक्षित तरीका यह है।', next: 'अगला सवाल', results: 'नतीजा देखें',
    complete: 'सवाल पूरे हुए', again: 'फिर से करें', more: 'मायस्कीम पर और देखें',
    saved: 'सहेजे गाइड', save: 'ऑफ़लाइन सहेजें', saving: 'सहेज रहे हैं…', print: 'प्रिंट करें या PDF सहेजें',
    savedOk: 'गाइड और ऑडियो सहेजे गए।', savedText: 'गाइड सहेजी गई। आवाज़ चलने पर ऑडियो भी सहेज सकते हैं।',
    saveFailed: 'इस ब्राउज़र में गाइड सहेजी नहीं गई।', noSaved: 'ऑफ़लाइन पढ़ने के लिए गाइड सहेजें।',
  },
  mr: {
    schemes: 'योजना शोधा', quiz: 'सुरक्षेचे प्रश्न', goal: 'कशासाठी मदत हवी आहे?', all: 'सर्व पाहा',
    account: 'बँक खाते उघडणे', farm: 'शेतीसाठी मदत', retirement: 'निवृत्ती', child: 'मुलीसाठी बचत',
    age: 'वयोगट', any: 'कोणतेही वय', none: 'या मार्गदर्शकांत जुळणारी योजना नाही. इतर पर्याय मायस्कीमवर पाहा.',
    eligibility: 'अर्जाआधी अधिकृत अटी पाहा.', official: 'अधिकृत माहिती', listen: 'ऐका',
    question: 'प्रश्न', yes: 'बरोबर.', retry: 'सुरक्षित पर्याय असा आहे.', next: 'पुढचा प्रश्न', results: 'निकाल पाहा',
    complete: 'प्रश्न पूर्ण झाले', again: 'पुन्हा करा', more: 'मायस्कीमवर अधिक पाहा',
    saved: 'साठवलेले मार्गदर्शक', save: 'ऑफलाइन साठवा', saving: 'साठवत आहे…', print: 'छापा किंवा PDF साठवा',
    savedOk: 'मार्गदर्शक व आवाज साठवला.', savedText: 'मार्गदर्शक साठवला. आवाज चालू झाल्यावर तोही साठवता येईल.',
    saveFailed: 'या ब्राउझरमध्ये मार्गदर्शक साठवता आला नाही.', noSaved: 'ऑफलाइन पाहण्यासाठी मार्गदर्शक साठवा.',
  },
};

export function learningLabel(language, view) {
  return (strings[language] ?? strings.en)[['quiz', 'saved'].includes(view) ? view : 'schemes'];
}

export function LearningDialog({ action, language, onClose }) {
  const t = strings[language] ?? strings.en;
  const [view, setView] = useState(action.view ?? 'schemes');
  const [goal, setGoal] = useState(action.goal ?? '');
  const [age, setAge] = useState('');
  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState(null);
  const [score, setScore] = useState(0);
  const [saved, setSaved] = useState(() => guideEntries(language));
  const [saving, setSaving] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const matches = view === 'saved' ? schemes.filter(scheme => saved.some(entry => entry.id === scheme.id)) : matchSchemes(goal, age);
  const voice = useVoice();
  const question = quiz[index];
  const [prompt, options, explanation] = question ? question[language] ?? question.en : [];

  function changeView(next) {
    voice.clear();
    setView(next);
  }
  const listen = (id, text) => voice.play(id, text, language, () => guideAudio(id, language));
  const listenLabel = id => voice.playback?.id === id ? copy[language].stopAudio : t.listen;
  async function save(scheme, text) {
    setSaving(scheme.id);
    setSaveStatus('');
    try {
      const audioSaved = await saveGuide(scheme.id, language, text);
      setSaved(guideEntries(language));
      setSaveStatus(audioSaved ? 'savedOk' : 'savedText');
    } catch {
      setSaveStatus('saveFailed');
    } finally {
      setSaving(null);
    }
  }

  return (
    <ToolDialog title={learningLabel(language, view)} closeLabel={copy[language].close} onClose={onClose}>
      <div className="tool-actions" role="group" aria-label={t.schemes + ' / ' + t.quiz}>
        {['schemes', 'quiz', 'saved'].map(tab => (
          <button key={tab} type="button" aria-pressed={view === tab} className={view === tab ? 'tool-primary' : 'tool-secondary'}
            onClick={() => changeView(tab)}>{t[tab]}</button>
        ))}
      </div>
      {voice.notice && <p className="tool-error" role="alert">{copy[language][voice.notice]}</p>}
      {saveStatus && <p className="tool-note" role="status">{t[saveStatus]}</p>}
      {view !== 'quiz' && (
        <>
          {view === 'schemes' && <>
          <div className="tool-form growth-inputs">
            <label>{t.goal}
              <select value={goal} onChange={event => { setGoal(event.target.value); setAge(''); }}>
                <option value="">{t.all}</option>
                {['account', 'farm', 'retirement', 'child'].map(value => <option value={value} key={value}>{t[value]}</option>)}
              </select>
            </label>
            {goal === 'retirement' && (
              <label>{t.age}
                <select value={age} onChange={event => setAge(event.target.value)}>
                  <option value="">{t.any}</option>
                  {['18-40', '41-59', '60+'].map(value => <option key={value}>{value}</option>)}
                </select>
              </label>
            )}
          </div>
          <p className="tool-note scheme-rule">{t.eligibility}</p>
          </>}
          <div className="scheme-list">
            {matches.map(scheme => {
              const [title, summary] = scheme[language] ?? scheme.en;
              return (
                <article className="scheme-card" key={scheme.id}>
                  <h3>{title}</h3><p>{summary}</p>
                  <div className="tool-actions">
                    <button type="button" className="tool-secondary" onClick={() => listen(scheme.id, title + '. ' + summary)}>
                      <Volume2 size={16} aria-hidden="true" />{listenLabel(scheme.id)}
                    </button>
                    <a className="tool-text" href={scheme.url} target="_blank" rel="noreferrer">{t.official} <ArrowUpRight size={15} aria-hidden="true" /></a>
                    {view === 'saved' ?
                      <button type="button" className="tool-text" onClick={() => printGuide(title, summary, scheme.url, languages[language].locale)}>{t.print}</button> :
                      <button type="button" className="tool-text" disabled={!!saving} onClick={() => save(scheme, title + '. ' + summary)}>
                        {saving === scheme.id ? t.saving : t.save}
                      </button>
                    }
                  </div>
                </article>
              );
            })}
            {!matches.length && <p>{view === 'saved' ? t.noSaved : t.none}</p>}
          </div>
          {view === 'schemes' && <a className="tool-text" href={sources.schemes.url} target="_blank" rel="noreferrer">{t.more} <ArrowUpRight size={15} aria-hidden="true" /></a>}
        </>
      )}
      {view === 'quiz' && (question ? (
        <div className="sample-question">
          <p className="tool-note">{t.question} {index + 1} / {quiz.length}</p>
          <h3>{prompt}</h3>
          <button type="button" className="tool-text" onClick={() => listen('prompt', prompt + ' ' + options.join('. '))}>
            <Volume2 size={16} aria-hidden="true" /> {listenLabel('prompt')}
          </button>
          <div className="quiz-answers">
            {options.map((option, choice) => (
              <button key={option} className="tool-secondary" type="button" disabled={selection !== null}
                aria-pressed={selection === choice} onClick={() => {
                  setSelection(choice);
                  if (choice === question.correct) setScore(score + 1);
                }}>{option}</button>
            ))}
          </div>
          {selection !== null && (
            <>
              <p className="quiz-feedback" role="status"><strong>{selection === question.correct ? t.yes : t.retry}</strong> {explanation}</p>
              <div className="tool-actions">
                <button type="button" className="tool-secondary" onClick={() => listen('feedback', explanation)}>
                  <Volume2 size={16} aria-hidden="true" /> {listenLabel('feedback')}
                </button>
                <button type="button" className="tool-primary" onClick={() => {
                  voice.clear();
                  setIndex(index + 1);
                  setSelection(null);
                }}>{index === quiz.length - 1 ? t.results : t.next}</button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="receipt" role="status">
          <strong>{t.complete} · {score} / {quiz.length}</strong>
          <button type="button" className="tool-primary" onClick={() => { setIndex(0); setScore(0); }}>{t.again}</button>
        </div>
      ))}
    </ToolDialog>
  );
}
