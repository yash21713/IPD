import { useState } from 'react';
import { amountToPaise, asciiDigits, rupees } from '../shared/money.js';
import { projectSavings } from '../shared/projection.js';
import { languages } from '../shared/languages.js';
import { copy } from './copy.js';
import { getDemoBank } from './BankDialog.jsx';
import { ToolDialog } from './ToolDialog.jsx';

const strings = {
  en: {
    title: 'Savings growth', fd: 'Fixed deposit', monthly: 'Monthly savings', principal: 'Starting amount in rupees',
    contribution: 'Add each month in rupees', rate: 'Annual interest (%)', term: 'Time', years: 'Years', months: 'Months',
    funded: 'Money you put in', interest: 'Interest earned', total: 'Estimated balance', useBalance: 'Use demo bank balance',
    perYear: 'Year', perMonth: 'Month', start: 'Start', chart: 'Estimated savings over time', details: 'Show values',
    fill: 'Enter an amount, annual rate and time to see a projection.',
    fdNote: 'Assumes quarterly compounding and a fixed rate. Taxes, fees and early withdrawal are excluded.',
    monthlyNote: 'Assumes monthly compounding, a constant rate and deposits at the end of each month. Taxes and fees are excluded.',
    bankUnavailable: 'Couldn’t load the demo balance. You can enter an amount instead.',
  },
  hi: {
    title: 'बचत की बढ़त', fd: 'फिक्स्ड डिपॉजिट', monthly: 'मासिक बचत', principal: 'शुरुआती रकम रुपये में',
    contribution: 'हर महीने जमा रुपये में', rate: 'सालाना ब्याज (%)', term: 'समय', years: 'साल', months: 'महीने',
    funded: 'आपकी जमा रकम', interest: 'कमाया गया ब्याज', total: 'अनुमानित बैलेंस', useBalance: 'डेमो बैंक का बैलेंस लें',
    perYear: 'साल', perMonth: 'महीना', start: 'शुरुआत', chart: 'समय के साथ अनुमानित बचत', details: 'रकम देखें',
    fill: 'अनुमान के लिए रकम, सालाना ब्याज और समय भरें।',
    fdNote: 'हर तिमाही ब्याज जुड़ने और दर स्थिर रहने का अनुमान है। टैक्स, शुल्क और समय से पहले निकासी इसमें शामिल नहीं हैं।',
    monthlyNote: 'दर स्थिर मानी गई है। हर महीने के अंत में जमा और मासिक चक्रवृद्धि ब्याज का अनुमान है। टैक्स और शुल्क इसमें शामिल नहीं हैं।',
    bankUnavailable: 'डेमो बैलेंस नहीं मिला। आप रकम भर सकते हैं।',
  },
  mr: {
    title: 'बचतीची वाढ', fd: 'मुदत ठेव', monthly: 'मासिक बचत', principal: 'सुरुवातीची रक्कम रुपयांत',
    contribution: 'दरमहा भरायची रक्कम रुपयांत', rate: 'वार्षिक व्याज (%)', term: 'कालावधी', years: 'वर्षे', months: 'महिने',
    funded: 'तुम्ही भरलेली रक्कम', interest: 'मिळालेले व्याज', total: 'अंदाजित शिल्लक', useBalance: 'डेमो बँकेची शिल्लक वापरा',
    perYear: 'वर्ष', perMonth: 'महिना', start: 'सुरुवात', chart: 'कालावधीनुसार अंदाजित बचत', details: 'रक्कम पाहा',
    fill: 'अंदाज पाहण्यासाठी रक्कम, वार्षिक व्याज आणि कालावधी भरा.',
    fdNote: 'दर स्थिर आणि व्याज तिमाही चक्रवाढीने जमा होते असे गृहीत धरले आहे. कर, शुल्क आणि मुदतपूर्व पैसे काढणे वगळले आहे.',
    monthlyNote: 'दर स्थिर असून दर महिन्याच्या शेवटी रक्कम भरली जाते व मासिक चक्रवाढ लागू होते, असे गृहीत धरले आहे. कर आणि शुल्क वगळले आहेत.',
    bankUnavailable: 'डेमो शिल्लक मिळाली नाही. तुम्ही रक्कम भरू शकता.',
  },
};

export function growthLabel(language) {
  return (strings[language] ?? strings.en).title;
}

function Chart({ projection, language, t, unit }) {
  const [selected, select] = useState(null);
  const points = projection.points;
  const current = points.find(point => point.month === selected) ?? points.at(-1);
  const numbers = new Intl.NumberFormat(languages[language].locale, { maximumFractionDigits: 2 });
  const amount = value => rupees(value, language);
  const period = month => month === 0 ? t.start : (unit === 'years' ? t.perYear : t.perMonth) + ' ' +
    numbers.format(unit === 'years' ? month / 12 : month);
  const max = projection.total;
  return (
    <div className="growth-results">
      <div className="balance-display">
        <span>{t.total} · {period(current.month)}</span>
        <strong>{amount(current.total)}</strong>
        <div className="growth-legend">
          <span><i aria-hidden="true" />{t.funded} {amount(current.paid)}</span>
          <span><i aria-hidden="true" />{t.interest} {amount(current.interest)}</span>
        </div>
      </div>
      <div className="growth-chart" role="group" aria-label={t.chart}>
        {points.map(point => (
          <button key={point.month} type="button" className="growth-column" aria-pressed={current.month === point.month}
            aria-label={period(point.month) + ' · ' + amount(point.total)} onClick={() => select(point.month)}>
            <span className="growth-track" aria-hidden="true">
              <i className="growth-interest" style={{ height: (max ? point.interest / max * 100 : 0) + '%' }} />
              <i className="growth-paid" style={{ height: (max ? point.paid / max * 100 : 0) + '%' }} />
            </span>
            <small>{point.month === 0 ? '0' : numbers.format(unit === 'years' ? point.month / 12 : point.month)}</small>
          </button>
        ))}
      </div>
      <p className="chart-unit">{unit === 'years' ? t.years : t.months}</p>
      <details className="growth-details">
        <summary>{t.details}</summary>
        <table>
          <thead><tr><th>{t.term}</th><th>{t.total}</th><th>{t.interest}</th></tr></thead>
          <tbody>{points.map(({ month, total, interest }) => (
            <tr key={month}><th scope="row">{period(month)}</th><td>{amount(total)}</td><td>{amount(interest)}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </div>
  );
}

export function GrowthDialog({ action, language, onClose }) {
  const t = strings[language] ?? strings.en;
  const [product, setProduct] = useState(action.product ?? 'fd');
  const [principal, setPrincipal] = useState(action.principal ?? '');
  const [contribution, setContribution] = useState(action.contribution ?? '');
  const [rate, setRate] = useState(action.rate ?? '');
  const [term, setTerm] = useState(String(action.months && action.months % 12 ? action.months : (action.months ?? 36) / 12));
  const [unit, setUnit] = useState(action.months && action.months % 12 ? 'months' : 'years');
  const [bank, setBank] = useState('');
  const interest = asciiDigits(rate).trim();
  const time = +asciiDigits(term);
  const months = unit === 'years' ? Math.round(time * 12) : time;
  const projection = projectSavings({
    principal: principal.trim() ? amountToPaise(principal) : 0,
    contribution: product === 'monthly' && contribution.trim() ? amountToPaise(contribution) : 0,
    rate: /^\d{1,3}(?:\.\d{1,3})?$/.test(interest) ? +interest : NaN,
    months,
    product,
  });
  async function useBalance() {
    setBank('loading');
    try {
      setPrincipal(String((await getDemoBank()).balance / 100));
      setBank('');
    } catch {
      setBank('error');
    }
  }
  return (
    <ToolDialog title={t.title} closeLabel={copy[language].close} onClose={onClose}>
      <div className="tool-actions growth-tabs" role="group" aria-label={t.title}>
        {['fd', 'monthly'].map(value => (
          <button key={value} type="button" className={product === value ? 'tool-primary' : 'tool-secondary'}
            aria-pressed={product === value} onClick={() => setProduct(value)}>{t[value]}</button>
        ))}
      </div>
      <div className="tool-form growth-inputs">
        <label>{t.principal}<input inputMode="decimal" maxLength={15} value={principal} onChange={event => setPrincipal(event.target.value)} /></label>
        <label>{t.rate}<input inputMode="decimal" maxLength={8} value={rate} onChange={event => setRate(event.target.value)} /></label>
        {product === 'monthly' && (
          <label>{t.contribution}<input inputMode="decimal" maxLength={15} value={contribution} onChange={event => setContribution(event.target.value)} /></label>
        )}
        <div className="term-input">
          <label>{t.term}<input inputMode="decimal" maxLength={6} value={term} onChange={event => setTerm(event.target.value)} /></label>
          <select aria-label={t.term + ' · ' + t.years + ' / ' + t.months} value={unit} onChange={event => {
            if (Number.isFinite(months)) setTerm(String(event.target.value === 'years' ? +(months / 12).toFixed(4) : months));
            setUnit(event.target.value);
          }}>
            <option value="years">{t.years}</option><option value="months">{t.months}</option>
          </select>
        </div>
      </div>
      <button type="button" className="tool-text" disabled={bank === 'loading'} onClick={useBalance}>{t.useBalance}</button>
      {bank === 'error' && <p className="tool-error" role="alert">{t.bankUnavailable}</p>}
      {projection ? <Chart projection={projection} language={language} t={t} unit={unit} /> : <p className="tool-note">{t.fill}</p>}
      <p className="tool-note growth-assumptions">{product === 'fd' ? t.fdNote : t.monthlyNote}</p>
    </ToolDialog>
  );
}
