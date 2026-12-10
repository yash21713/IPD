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
