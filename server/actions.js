import { payees } from '../shared/bank.js';
import { amountToPaise, asciiDigits } from '../shared/money.js';

const practice = /\b(?:demo (?:bank|account|balance|statement|passbook|transfer|payment|bill)|sandbox (?:account|bank|balance|transfer|payment)|practice (?:account|transfer|payment))\b|डेमो\s*(?:बैंक|बँक|खात|बैलेंस|शिल्लक)|नमुना खात/iu;
const payment = /\b(?:send|transfer|pay)\b|भेज(?:ना|ो|ें)|पाठव|भरा|भुगतान/iu;
const bills = /\b(?:bill|electricity|water)\b|बिल|बिजली|वीज/iu;
const amountPattern = /(?:₹\s*|\b(?:rs\.?|inr)\s*)(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rupees?|रुप[एये]|रुपये|रु\.?)/iu;

export function bankAction(question, isAccountRequest = false) {
  if (!isAccountRequest && !practice.test(question)) return null;
  const isPayment = payment.test(question);
  const kind = bills.test(question) ? 'bill' : 'transfer';
  const target = Object.entries(payees).find(([, entry]) => entry.kind === kind &&
    entry.aliases.some(alias => question.toLowerCase().includes(alias)))?.[0];
  const numbers = asciiDigits(question);
  const money = numbers.match(amountPattern);
  const amount = money?.[1] ?? money?.[2] ?? numbers.match(/\b(?:send|transfer|pay)\s+(\d[\d,]*(?:\.\d{1,2})?)/i)?.[1];
  return {
    type: 'bank', view: isPayment ? 'payment' : 'balance', kind,
    ...(target ? { payee: target } : {}),
    ...(amount && amountToPaise(amount) ? { amount: amount.replace(/,/g, '') } : {}),
  };
}

const fd = /\b(?:fd|fixed deposit|term deposit)\b|एफडी|फिक्स्ड डिपॉजिट|सावधि जमा|मुदत ठेव|मुदत ठेवी/iu;
const recurring = /\b(?:rd|recurring deposit|monthly deposits?|monthly savings|per month|each month|every month)\b|दरमहा|दर महिन्याला|हर महीने|मासिक/iu;
const growth = /\b(?:grow|growth|projection|maturity|calculator|calculate|multiply|earn|returns?|how much|compound|invest)\b|कितना|किती|वाढेल|वाढ|रिटर्न|मुनाफा|परतावा|हिशोब|बढ़े|बढे/iu;
const currency = '(?:rupees?|रुपये|रुपए|रु\\.?|rs\\.?)';
const magnitude = new Map([['k', 1_000], ['thousand', 1_000], ['हजार', 1_000], ['हज़ार', 1_000],
  ['lakh', 100_000], ['lac', 100_000], ['लाख', 100_000], ['crore', 10_000_000], ['करोड़', 10_000_000], ['कोटी', 10_000_000]]);
const amountToken = '([0-9][0-9,]*(?:\\.[0-9]{1,2})?)(?:\\s*(k|thousand|हजार|हज़ार|lakh|lac|लाख|crore|करोड़|कोटी)(?!\\p{L}))?';
const monthlyWords = '(?:per month|every month|each month|a month|monthly|हर महीने|दरमहा|दर महिन्याला|महिन्याला)';
const currencyAmount = new RegExp('(?:₹\\s*|\\b(?:rs\\.?|inr)\\s*)' + amountToken + '|' + amountToken + '\\s*' + currency, 'giu');
const monthlyAmount = new RegExp('(?:₹\\s*)?' + amountToken + '\\s*(?:' + currency + '\\s*)?' + monthlyWords + '|' + monthlyWords + '\\s*(?:₹\\s*)?' + amountToken, 'iu');

function inputAmount(value, scale) {
  const paise = value && amountToPaise(value);
  const total = paise === null ? NaN : paise * (magnitude.get(scale?.toLowerCase()) ?? 1) / 100;
  return Number.isFinite(total) && total < 100_000_000 ? String(total) : undefined;
}

export function growthAction(question, previous = '') {
  const followUp = /^(?:and\b|what if\b|how about\b|for \d|और|आणि|जर)/iu.test(question) &&
    (fd.test(previous) || recurring.test(previous)) && growth.test(previous);
  if (!(growth.test(question) || followUp) || !(fd.test(question) || recurring.test(question) ||
      /savings calculator|savings growth|बचत कैलकुलेटर|बचतीचा हिशोब/iu.test(question) || followUp)) return null;
  const read = message => {
    const numbers = asciiDigits(message);
    const rate = numbers.match(/(\d{1,3}(?:\.\d{1,3})?)\s*(?:%|percent|प्रतिशत|फीसदी|टक्के|टक्क्यां)/iu)?.[1];
    const term = numbers.match(/(\d{1,3}(?:\.\d+)?)\s*(years?|yrs?|months?|mos?|साल|वर्ष[ेां]*|महीन[ेों]|महिन[े्य])/iu);
    const monthly = numbers.match(monthlyAmount);
    const contribution = monthly && inputAmount(monthly[1] ?? monthly[3], monthly[2] ?? monthly[4]);
    const rest = monthly ? numbers.replace(monthly[0], ' ') : numbers;
    const amounts = [...rest.matchAll(currencyAmount)];
    const plain = rest.match(new RegExp('\\b(?:invest|deposit|have|put in|save)\\s+' + amountToken + '(?![\\d,.%])', 'iu'));
    const principal = amounts.length ? inputAmount(amounts[0][1] ?? amounts[0][3], amounts[0][2] ?? amounts[0][4])
      : plain ? inputAmount(plain[1], plain[2]) : undefined;
    const months = term && Math.round(+term[1] * (/years?|yrs?|साल|वर्ष/iu.test(term[2]) ? 12 : 1));
    return {
      ...(rate !== undefined && +rate <= 100 ? { rate } : {}),
      ...(months >= 1 && months <= 600 ? { months } : {}),
      ...(principal !== undefined ? { principal } : {}),
      ...(contribution != null && contribution !== undefined ? { contribution } : {}),
    };
  };
  const fields = { ...(followUp ? read(previous) : {}), ...read(question) };
  if (/\b(?:latest|current|which bank|highest)\b|ताज़ा|सध्या/iu.test(question) && fields.rate === undefined) return null;
  return {
    type: 'growth',
    product: fd.test(question) || (followUp && fd.test(previous)) ? 'fd' : 'monthly',
    ...fields,
  };
}

export function learningAction(question) {
  if (/\b(?:quiz|practice safe banking|test me on (?:upi|fraud))\b|सुरक्षा सवाल|सुरक्षेचे प्रश्न/iu.test(question)) {
    return { type: 'learning', view: 'quiz' };
  }
  const choices = [
    ['farm', /\b(?:farmers?|farming|pm[ -]?kisan|farm support)\b|खेती|किसान|शेती|शेतकरी/iu],
    ['retirement', /\b(?:retirement|pension|atal|senior citizen)\b|पेंशन|पेन्शन|निवृत्ती/iu],
    ['child', /\b(?:sukanya|girl child|daughter)\b|सुकन्या|बेटी|मुलगी/iu],
    ['account', /\b(?:jan[ -]?dhan|pmjdy|bank account)\b|जन\s*धन/iu],
  ];
  if (!/\b(?:today|current|latest|rate)\b|ताज़ा|आज|सध्या/iu.test(question) &&
      /\b(?:schemes?|eligible|eligibility|apply|qualify|benefit|recommend)\b|योजना|पात्र|आवेदन|अर्ज|लाभ/iu.test(question)) {
    const match = choices.find(([, pattern]) => pattern.test(question));
    if (match || /government schemes?|सरकारी योजना/iu.test(question)) {
      return { type: 'learning', view: 'schemes', ...(match ? { goal: match[0] } : {}) };
    }
  }
  return null;
}
