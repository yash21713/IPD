import { useEffect, useState } from 'react';
import { ReceiptText, Volume2 } from 'lucide-react';
import { payees, payeeName } from '../shared/bank.js';
import { amountToPaise, asciiDigits, rupees } from '../shared/money.js';
import { languages } from '../shared/languages.js';
import { copy } from './copy.js';
import { ToolDialog } from './ToolDialog.jsx';
import { useVoice } from './useVoice.js';
import { offlinePassbook, savePassbook } from './offline.js';

const strings = {
  en: {
    title: 'Demo bank', practice: 'Practice with pretend money.', balance: 'Available balance', activity: 'Recent activity', opening: 'Starting balance',
    send: 'Send demo money', bill: 'Pay a demo bill', payee: 'Pay to', amount: 'Amount in rupees', review: 'Review payment',
    read: 'Hear the details', approve: 'Confirm details', voice: 'Confirm by voice', phrase: 'Say “I confirm”, then stop recording.',
    recognized: 'Spoken confirmation received.', notRecognized: 'Say “I confirm”, or use the button below.',
    code: 'Demo verification code', codeHint: 'Enter the six digits shown here.', complete: 'Make demo payment',
    paid: 'Demo payment complete.', done: 'View balance', back: 'Back', loading: 'Loading…',
    invalidPayment: 'Choose a payee and a valid amount.', notEnough: 'There is not enough demo money in this account.',
    invalidCode: 'That code does not match. Check the six digits.', expired: 'This verification has ended. Start a new payment.',
    reviewRequired: 'Review the payment again to get a new code.', unavailable: 'The demo bank is temporarily unavailable.',
    to: 'Payee', from: 'Demo account',
    offline: 'Offline passbook · saved balance only', synced: 'Last updated',
  },
  hi: {
    title: 'डेमो बैंक', practice: 'काल्पनिक पैसों से अभ्यास करें।', balance: 'उपलब्ध बैलेंस', activity: 'हाल के लेनदेन', opening: 'शुरुआती बैलेंस',
    send: 'डेमो पैसे भेजें', bill: 'डेमो बिल भरें', payee: 'किसे भेजें', amount: 'रकम रुपये में', review: 'भुगतान जाँचें',
    read: 'जानकारी सुनें', approve: 'जानकारी की पुष्टि करें', voice: 'बोलकर पुष्टि करें', phrase: '“मैं पुष्टि करता हूँ” या “हाँ” बोलें।',
    recognized: 'बोलकर पुष्टि मिल गई।', notRecognized: '“हाँ” बोलें या नीचे बटन दबाएँ।',
    code: 'डेमो पुष्टि कोड', codeHint: 'यहाँ दिख रहे छह अंक भरें।', complete: 'डेमो भुगतान करें',
    paid: 'डेमो भुगतान पूरा हुआ।', done: 'बैलेंस देखें', back: 'वापस', loading: 'लोड हो रहा है…',
    invalidPayment: 'पैसे पाने वाले को चुनें और सही रकम भरें।', notEnough: 'इस खाते में इतने डेमो पैसे नहीं हैं।',
    invalidCode: 'कोड मेल नहीं खाता। छह अंक जाँचें।', expired: 'पुष्टि की अवधि खत्म हो गई। नया भुगतान शुरू करें।',
    reviewRequired: 'नए कोड के लिए भुगतान फिर जाँचें।', unavailable: 'डेमो बैंक अभी उपलब्ध नहीं है।',
    to: 'पाने वाला', from: 'डेमो खाता',
    offline: 'ऑफ़लाइन पासबुक · सहेजा हुआ बैलेंस', synced: 'आखिरी अपडेट',
  },
  mr: {
    title: 'डेमो बँक', practice: 'काल्पनिक पैशांनी सराव करा.', balance: 'उपलब्ध शिल्लक', activity: 'अलीकडचे व्यवहार', opening: 'सुरुवातीची शिल्लक',
    send: 'डेमो पैसे पाठवा', bill: 'डेमो बिल भरा', payee: 'कोणाला पाठवायचे', amount: 'रक्कम रुपयांत', review: 'पेमेंट तपासा',
    read: 'तपशील ऐका', approve: 'तपशील मान्य करा', voice: 'बोलून खात्री करा', phrase: '“मी खात्री करतो” किंवा “हो” म्हणा.',
    recognized: 'बोलून दिलेली खात्री मिळाली.', notRecognized: '“हो” म्हणा किंवा खालील बटण दाबा.',
    code: 'डेमो पडताळणी कोड', codeHint: 'इथे दिसणारे सहा अंक भरा.', complete: 'डेमो पेमेंट करा',
    paid: 'डेमो पेमेंट पूर्ण झाले.', done: 'शिल्लक पाहा', back: 'मागे', loading: 'लोड होत आहे…',
    invalidPayment: 'पैसे घेणारी व्यक्ती निवडा आणि योग्य रक्कम भरा.', notEnough: 'या खात्यात पुरेसे डेमो पैसे नाहीत.',
    invalidCode: 'कोड जुळत नाही. सहा अंक तपासा.', expired: 'पडताळणीची वेळ संपली. नवीन पेमेंट सुरू करा.',
    reviewRequired: 'नवीन कोडसाठी पेमेंट पुन्हा तपासा.', unavailable: 'डेमो बँक सध्या उपलब्ध नाही.',
    to: 'प्राप्तकर्ता', from: 'डेमो खाते',
    offline: 'ऑफलाइन पासबुक · साठवलेली शिल्लक', synced: 'शेवटची नोंद',
  },
};

export async function getDemoBank(signal) {
  try {
    const reply = await fetch('/api/bank', { signal });
    if (!reply.ok) throw new Error('unavailable');
    const bank = await reply.json();
    savePassbook(bank);
    return bank;
  } catch (error) {
    const saved = !signal?.aborted && offlinePassbook();
    if (saved) return saved;
    throw error;
  }
}

async function bankRequest(path, body) {
  const reply = await fetch('/api/bank/payments' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const result = await reply.json();
  if (!reply.ok) throw new Error(result.error ?? 'unavailable');
  return result;
}

export function BankDialog({ action, language, onClose, onGrowth, growthLabel }) {
  const t = strings[language] ?? strings.en;
  const interfaceCopy = copy[language];
  const [bank, setBank] = useState(null);
  const [view, setView] = useState(action.view === 'payment' ? 'payment' : 'balance');
  const [kind, setKind] = useState(action.kind ?? 'transfer');
  const [payee, setPayee] = useState(action.payee ?? '');
  const [amount, setAmount] = useState(action.amount ?? '');
  const [payment, setPayment] = useState(null);
  const [issued, setIssued] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState(null);
  const [disconnected, setDisconnected] = useState(() => !navigator.onLine);
  const voice = useVoice(text => {
    const phrase = text.toLowerCase().replace(/[.!?।,]/gu, '').trim();
    setHeard(/^(?:yes|i confirm(?: the payment)?|confirm|हाँ|हां|मैं पुष्टि करत[ाी] हूँ|हो|मी खात्री करत[ोे])$/iu.test(phrase));
  });
  const money = paise => rupees(paise, language);
  const date = new Intl.DateTimeFormat(languages[language].locale, { day: 'numeric', month: 'short' });
  const syncTime = new Intl.DateTimeFormat(languages[language].locale, { dateStyle: 'medium', timeStyle: 'short' });
  const offline = disconnected || bank?.offline;

  useEffect(() => {
    const controller = new AbortController();
    const load = () => getDemoBank(controller.signal).then(saved => {
      setBank(saved);
      if (saved.offline) setView('balance');
    }).catch(() => {
      if (!controller.signal.aborted) setError('unavailable');
    });
    const lost = () => { setDisconnected(true); setView('balance'); };
    const back = () => { setDisconnected(false); setError(''); load(); };
    load();
    window.addEventListener('offline', lost);
    window.addEventListener('online', back);
    return () => {
      controller.abort();
      window.removeEventListener('offline', lost);
      window.removeEventListener('online', back);
    };
  }, []);

  function go(next) {
    voice.clear();
    setError('');
    setHeard(null);
    setView(next);
  }

  async function run(work) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (failure) {
      setError(t[failure.message] ? failure.message : 'unavailable');
    } finally {
      setBusy(false);
    }
  }

  function start(nextKind) {
    setKind(nextKind);
    setAmount('');
    setPayee('');
    go('payment');
  }

  const party = payment && payeeName(payment.payee, language);
  const readback = payment && t.to + ' ' + party + '. ' + t.amount + ' ' + money(payment.paise) + '. ' + t.practice;

  return (
    <ToolDialog title={t.title} closeLabel={interfaceCopy.close} onClose={onClose}>
      <p className="tool-note">{t.practice}</p>
      {bank && offline && <p className="tool-note offline-passbook" role="status">
        {t.offline}. {t.synced} {syncTime.format(bank.syncedAt)}.
      </p>}
      {error && <p className="tool-error" role="alert">{t[error]}</p>}
      {!bank && !error && <p role="status">{t.loading}</p>}
      {bank && view === 'balance' && (
        <>
          <div className="balance-display">
            <span>{t.balance}</span><strong>{money(bank.balance)}</strong><small>{bank.account}</small>
          </div>
          {!offline && <div className="tool-actions">
            <button type="button" className="tool-primary" onClick={() => start('transfer')}>{t.send}</button>
            <button type="button" className="tool-secondary" onClick={() => start('bill')}>{t.bill}</button>
          </div>}
          <button className="tool-text" type="button" onClick={() => onGrowth(bank.balance)}>{growthLabel}</button>
          <h3 className="tool-subheading">{t.activity}</h3>
          <ul className="ledger-list">
            {bank.entries.map(entry => (
              <li key={entry.id}>
                <span>{entry.kind === 'opening' ? t.opening : payeeName(entry.payee, language)} <small>{date.format(entry.created)}</small></span>
                <strong className={entry.paise > 0 ? 'credit' : undefined}>{entry.paise > 0 ? '+' : ''}{money(entry.paise)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {bank && view === 'payment' && (
        <form className="tool-form" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            setPayment(await bankRequest('', { payee, amount }));
            go('review');
          });
        }}>
          <h3>{kind === 'bill' ? t.bill : t.send}</h3>
          <label>{t.payee}
            <select value={payee} required onChange={event => setPayee(event.target.value)}>
              <option value="">—</option>
              {Object.entries(payees).filter(([, entry]) => entry.kind === kind).map(([id]) => (
                <option key={id} value={id}>{payeeName(id, language)}</option>
              ))}
            </select>
          </label>
          <label>{t.amount}
            <input value={amount} inputMode="decimal" maxLength={15} required onChange={event => setAmount(event.target.value)} />
          </label>
          <div className="tool-actions">
            <button className="tool-primary" type="submit" disabled={busy || !payee || !amountToPaise(amount)}>{t.review}</button>
            <button className="tool-secondary" type="button" onClick={() => go('balance')} disabled={busy}>{t.back}</button>
          </div>
        </form>
      )}
      {view === 'review' && payment && (
        <>
          <dl className="payment-details">
            <div><dt>{t.from}</dt><dd>{bank.account}</dd></div>
            <div><dt>{t.to}</dt><dd>{party}</dd></div>
            <div><dt>{t.amount}</dt><dd>{money(payment.paise)}</dd></div>
          </dl>
          <div className="tool-actions">
            <button className="tool-secondary" type="button" onClick={() => voice.play('bank-details', readback, language)} disabled={busy || Boolean(voice.capture)}>
              <Volume2 size={17} aria-hidden="true" /> {voice.playback ? interfaceCopy.stopAudio : t.read}
            </button>
            <button className="tool-secondary" type="button" onClick={() => voice.record(language)} disabled={busy || (voice.capture && voice.capture !== 'recording')}>
              {voice.capture === 'recording' ? interfaceCopy.stopMic : t.voice}
            </button>
          </div>
          <p className="tool-note" role="status">{
            voice.notice && voice.notice !== 'review' ? interfaceCopy[voice.notice] : voice.capture === 'recording' ? t.phrase :
              voice.capture === 'transcribing' ? interfaceCopy.transcribing : heard === true ? t.recognized : heard === false ? t.notRecognized : ''
          }</p>
          <div className="tool-actions">
            <button className="tool-primary" type="button" disabled={busy || Boolean(voice.capture)} onClick={() =>
              run(async () => {
                setIssued(await bankRequest('/' + payment.id + '/review', { accepted: true, method: heard ? 'voice' : 'tap' }));
                setCode('');
                go('code');
              })}>{t.approve}</button>
            <button className="tool-secondary" type="button" onClick={() => go('payment')} disabled={busy}>{t.back}</button>
          </div>
        </>
      )}
      {view === 'code' && issued && (
        <form className="tool-form" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            const output = await bankRequest('/' + payment.id + '/confirm', { code: asciiDigits(code) });
            savePassbook(output.bank);
            setBank(output.bank);
            go('receipt');
          });
        }}>
          <p className="demo-code"><span>{t.code}</span><strong>{issued.code}</strong></p>
          <label>{t.codeHint}
            <input autoFocus inputMode="numeric" value={code} maxLength={6} onChange={event => setCode(event.target.value)} />
          </label>
          <div className="tool-actions">
            <button className="tool-primary" type="submit" disabled={busy || !/^\d{6}$/.test(asciiDigits(code))}>{t.complete}</button>
            <button className="tool-secondary" type="button" onClick={() => go('payment')} disabled={busy}>{t.back}</button>
          </div>
        </form>
      )}
      {view === 'receipt' && payment && (
        <div className="receipt" role="status">
          <ReceiptText size={30} aria-hidden="true" />
          <strong>{t.paid}</strong><span>{money(payment.paise)} · {party}</span>
          <button className="tool-primary" type="button" onClick={() => go('balance')}>{t.done}</button>
        </div>
      )}
    </ToolDialog>
  );
}

export function bankLabel(language) {
  return (strings[language] ?? strings.en).title;
}
