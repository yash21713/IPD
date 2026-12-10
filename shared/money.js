import { languages } from './languages.js';

export function asciiDigits(text) {
  const zeros = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];
  return String(text).replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/gu, char => {
    const code = char.codePointAt(0);
    return String(code - zeros.find(zero => code >= zero && code - zero <= 9));
  });
}

export function amountToPaise(value) {
  const text = asciiDigits(value).trim();
  if (text.includes(',') && !/^\d{1,3}(?:,\d{2,3})*,\d{3}(?:\.\d{1,2})?$/.test(text)) return null;
  const normalized = text.replace(/,/g, '');
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [rupees, fraction = ''] = normalized.split('.');
  return Number(rupees) * 100 + Number(fraction.padEnd(2, '0'));
}

export function rupees(paise, language = 'en', decimals = false) {
  return new Intl.NumberFormat(languages[language]?.locale ?? 'en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: decimals ? 2 : 0, maximumFractionDigits: 2,
  }).format(paise / 100);
}
