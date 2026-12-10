import { load } from 'cheerio';
import { languages } from '../shared/languages.js';

const ibja = { title: 'IBJA · Retail gold rates', url: 'https://ibja.co/' };
const rbi = { title: 'RBI · Current rates', url: 'https://www.rbi.org.in/' };
const postOffice = { title: 'India Post · Savings schemes', url: 'https://www.indiapost.gov.in/banking-services/savings' };
const sbi = { title: 'SBI · Retail domestic term deposits', url: 'https://sbi.bank.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits?inheritRedirect=true' };
const todayIndia = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' });
const freshness = /\b(?:today(?:'s)?|latest|current(?:ly)?|right now|this (?:week|month|year)|as of|updates?|recent|look up|search the web)\b|आज|ताज़ा|ताजा|अभी|फिलहाल|सध्या|आजचा|आजचे|नवीनतम|ऑनलाइन शोध/iu;
const market = /\b(?:price of (?:gold|silver)|(?:gold|silver) (?:price|rate)|exchange rate|forex rate|(?:rbi )?repo rate|(?:fd|fixed deposit|savings account|loan|ppf|postal savings) (?:interest )?rates?)\b|सोने का (?:भाव|दाम)|सोने(?:चा|चे) (?:भाव|दर)|चांदी का भाव|सोन्याचा भाव|रेपो दर|मुदत ठेवीचा दर/iu;
const gold = /\bgold\b|सोन[े्य]|सोना|स्वर्ण|गोल्ड/iu;
const repo = /\brepo rate\b|रेपो (?:दर|रेट)/iu;
const definition = /\b(?:mean(?:s|ing)?|definition|explain|how (?:does|do)|what affects)\b|मतलब|अर्थ|म्हणजे|समझा/iu;
const historical = /\b(?:history|historical|previous year|last year|yesterday|in 20(?:0\d|1\d|2\d))\b|पिछले साल|गेल्या वर्षी|कालचा|बीते साल/iu;
const karat = /\b(14|18|20|22|24)\s*(?:k|kt|karat|carat)\b|(१४|१८|२०|२२|२४|14|18|20|22|24)\s*(?:कैरेट|कॅरेट|कैरट)/iu;
const stableSources = ['rbi.org.in', 'sebi.gov.in', 'pmjdy.gov.in', 'indiapost.gov.in',
  'npci.org.in', 'ibja.co', 'ibjarates.com', 'sbi.co.in', 'hdfcbank.com', 'icicibank.com',
  'axisbank.com', 'bankofbaroda.in', 'livemint.com', 'economictimes.indiatimes.com', 'business-standard.com',
  'thehindu.com', 'indianexpress.com', 'moneycontrol.com', 'financialexpress.com', 'reuters.com'];

export function researchIntent(question, previous = '') {
  const isGold = gold.test(question) || (gold.test(previous) && karat.test(question) && question.length < 95);
  if (!historical.test(question) && isGold &&
      (freshness.test(question) || market.test(question) || karat.test(question) || /भाव|दाम|कीमत|किंमत|दर|\bhow much\b/iu.test(question)) &&
      !/\b(?:invest(?:ing|ment)?|fund|etf|loan|bond|forecast|predict|will)\b|निवेश|गुंतवणूक|कर्ज|लोन/iu.test(question)) return 'gold';
  if (!historical.test(question) && repo.test(question) && (!definition.test(question) || freshness.test(question))) return 'repo';
  const current = freshness.test(question) || /\b(?:rates?|interest)\b|दर|ब्याज|व्याज/iu.test(question);
  if (current && !historical.test(question) && (!definition.test(question) || freshness.test(question))) {
    if (/\b(?:sbi|state bank of india)\b|एसबीआई|स्टेट बँक/iu.test(question) &&
        /\b(?:fd|fixed deposit|term deposit)\b|एफडी|मुदत ठेव/iu.test(question)) return 'sbi';
    if (/\b(?:ppf|scss|nsc|kisan vikas patra|sukanya samriddhi|post office)\b|पीपीएफ|सुकन्या समृद्धि|सुकन्या समृद्धी|पोस्ट ऑफिस/iu.test(question)) return 'post';
  }
  if (freshness.test(question) || (market.test(question) && !definition.test(question))) return 'search';
  return null;
}

function digits(value) {
  return value.replace(/[०-९]/gu, char => String(char.charCodeAt(0) - 0x966));
}

async function readUrl(url, signal, options = {}) {
  const timeout = AbortSignal.timeout(7_000);
  try {
    const reply = await fetch(url, {
      signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
      ...options,
    });
    if (!reply.ok || !reply.body) return null;
    const reader = reply.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let result = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return result + decoder.decode();
      size += value.byteLength;
      if (size > 1_500_000) {
        await reader.cancel();
        return null;
      }
      result += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  }
}

const gradeSelectors = {
  24: '#lblFineGold999', 22: '#lblSellingPriceFor22KT', 20: '#PriceFor20KT',
  18: '#lblBuyingPriceFor22KT', 14: '#PriceFor14KT',
};

export function readGoldRates(html, now = new Date()) {
  const page = load(html);
  const dateText = page('#lblDate').text().trim();
  const dateParts = dateText.match(/^(\d\d)\/(\d\d)\/(\d{4})$/);
  const session = page('#lblHeaderTextForTimeUnit').text().match(/\b(AM|PM)\b/)?.[1];
  if (!dateParts || !session) return null;
  const [, day, month, year] = dateParts;
  const date = new Date(Date.UTC(+year, +month - 1, +day, 12));
  const today = new Date(todayIndia.format(now) + 'T12:00:00Z');
  if (date.getUTCDate() !== +day || date.getUTCMonth() + 1 !== +month ||
      date > today || today - date > 7 * 86_400_000) return null;
  const rates = Object.fromEntries(Object.entries(gradeSelectors).flatMap(([grade, selector]) => {
    const value = Number(page(selector).text().replace(/[₹,\s]/gu, ''));
    return Number.isFinite(value) && value > 0 ? [[grade, value]] : [];
  }));
  return Object.keys(rates).length ? { date, session, rates } : null;
}

function liveGold(html, { language, messages }) {
  const data = readGoldRates(html);
  if (!data) return null;
  const question = messages.at(-1).content;
  const requested = digits(question).match(karat);
  const grades = requested ? [+((requested[1] ?? requested[2]))] : [24, 22];
  const weight = /\b(\d{1,3}(?:\.\d+)?)\s*(?:g(?:rams?)?|ग्राम|ग्रॅम)(?!\p{L})/iu.exec(digits(question));
  const grams = weight && +weight[1] > 0 ? +weight[1] : 1;
  const money = new Intl.NumberFormat(languages[language].locale, {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0,
  });
  const quotes = grades.filter(grade => data.rates[grade]).map(grade => [grade, money.format(data.rates[grade] * grams)]);
  if (!quotes.length) return null;
  const date = new Intl.DateTimeFormat(languages[language].locale, {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: 'long', day: 'numeric',
  }).format(data.date);
  const text = {
    en: () => `IBJA’s indicative India gold rates for ${date} (${data.session}): ${quotes.map(([grade, amount]) => `${grade}K ${amount}`).join(' and ')} per ${grams === 1 ? 'gram' : `${grams} grams`}. GST and making charges are extra. A local jeweller’s quote may differ.`,
    hi: () => `IBJA के ${date} (${data.session}) के भारत में सोने के सांकेतिक भाव: ${quotes.map(([grade, amount]) => `${grade} कैरेट ${amount}`).join(' और ')} प्रति ${grams} ग्राम। जीएसटी और बनवाई अलग हैं। स्थानीय दुकान का भाव अलग हो सकता है।`,
    mr: () => `IBJA नुसार ${date} (${data.session}) रोजी भारतातील सोन्याचे सूचक दर: ${quotes.map(([grade, amount]) => `${grade} कॅरेट ${amount}`).join(' आणि ')} प्रति ${grams} ग्रॅम. जीएसटी व घडणावळ वेगळी आहे. स्थानिक दुकानाचा दर वेगळा असू शकतो.`,
  };
  return { text: (text[language] ?? text.en)(), sources: [ibja], mode: 'web' };
}

function liveRepo(html, language) {
  const page = load(html);
  const row = page('th').filter((_, el) => /^\s*Policy Repo Rate\s*$/i.test(page(el).text())).first().parent();
  const rate = row.find('td').text().match(/\b(?:\d{1,2})(?:\.\d{1,2})?%/)?.[0];
  if (!rate) return null;
  const text = {
    en: `The RBI lists the policy repo rate as ${rate}. This is the rate at which the RBI lends short-term funds to banks against eligible securities.`,
    hi: `RBI की वेबसाइट पर नीतिगत रेपो दर ${rate} है। इस दर पर RBI बैंकों को गिरवी रखी गई पात्र प्रतिभूतियों के बदले कम समय के लिए पैसा देता है।`,
    mr: `RBI च्या संकेतस्थळावर धोरणात्मक रेपो दर ${rate} आहे. या दराने RBI पात्र रोखे तारण घेऊन बँकांना अल्प मुदतीसाठी पैसे देते.`,
  };
  return { text: text[language] ?? text.en, sources: [rbi], mode: 'web' };
}

function liveDeposit(html, chat, intent) {
  const { language, messages } = chat;
  const question = messages.at(-1).content;
  const $ = load(html);
  const label = {
    en: 'Published annual interest',
    hi: 'प्रकाशित सालाना ब्याज',
    mr: 'प्रकाशित वार्षिक व्याज',
  }[language] ?? 'Published annual interest';
  if (intent === 'sbi') {
    const table = $('table').filter((_, element) => /revised rates for public/i.test($(element).text()) &&
      /revised rates for senior citizen/i.test($(element).text())).first();
    const rows = table.find('tr').toArray().map(row => $(row).find('td').toArray().map(cell => $(cell).text().trim()))
      .filter(cells => cells.length === 5 && /^\d/.test(cells[0]) && /^\d+(?:\.\d+)?/.test(cells[2]) && /^\d+(?:\.\d+)?/.test(cells[4]));
    const years = +(/\b(\d+)\s*years?\b/iu.exec(digits(question))?.[1] ?? 1);
    const row = rows.find(([term]) => {
      const bounds = term.match(/^(\d+)\s+years?.*?(?:less than|up to)\s+(\d+)\s+years?/i);
      return bounds && years >= +bounds[1] && (/up to/i.test(term) ? years <= +bounds[2] : years < +bounds[2]);
    });
    if (!row) return null;
    const [, , standard, , senior] = row;
    const format = value => value.replace(/[^\d.]/g, '') + '%' + (value.includes('*') ? '*' : '');
    const text = {
      en: `SBI lists ${format(standard)} per year for the general public and ${format(senior)} for senior citizens for a ${years}-year retail domestic FD below ₹3 crore. Check the listed effective date and any footnotes before booking.`,
      hi: `₹3 करोड़ से कम की ${years} साल की घरेलू खुदरा एफडी के लिए SBI की सालाना दर सामान्य ग्राहकों के लिए ${format(standard)} और वरिष्ठ नागरिकों के लिए ${format(senior)} है। एफडी खोलने से पहले प्रभावी तारीख और शर्तें देखें।`,
      mr: `₹३ कोटींपेक्षा कमी रकमेच्या ${years} वर्षांच्या देशांतर्गत किरकोळ मुदत ठेवीसाठी SBI चा वार्षिक दर सर्वसामान्यांसाठी ${format(standard)} आणि ज्येष्ठ नागरिकांसाठी ${format(senior)} आहे. ठेव उघडण्यापूर्वी लागू तारीख व अटी तपासा.`,
    };
    return { text: text[language] ?? text.en, sources: [sbi], mode: 'web' };
  }
  const product = [
    [/\bppf\b|पीपीएफ/iu, /Public Provident Fund Account/i],
    [/\bscss\b|senior citizens?/iu, /Senior Citizens Savings Scheme/i],
    [/\bnsc\b/iu, /National Savings Certificates/i],
    [/\b(?:rd|recurring deposit)\b/iu, /National Savings Recurring Deposit/i],
    [/\bsukanya\b|सुकन्या/iu, /Sukanya Samriddhi Account/i],
    [/\bkisan vikas patra\b/iu, /Kisan Vikas Patra/i],
  ].find(([pattern]) => pattern.test(question))?.[1] ?? /^Post Office Savings Account/i;
  const heading = $('h3').filter((_, el) => product.test($(el).text())).first();
  const rates = heading.parent().text().match(/Rate of Interest:\s*(\d+(?:\.\d+)?%)(?:\s*to\s*(\d+(?:\.\d+)?%))?/i);
  if (!heading.length || !rates) return null;
  return { text: `${heading.text().trim()} · ${label} ${rates[1]}${rates[2] ? '–' + rates[2] : ''}.`, sources: [postOffice], mode: 'web' };
}

export function searchQuery(question, previous = '') {
  const query = question.length < 90 && /^(?:and|what about|how about|और|आणि|त्याचे)\b/iu.test(question)
    ? `${previous} ${question}` : question;
  return query.replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b[A-Z]{5}\d{4}[A-Z]\b|\d(?:[\s-]?\d){7,}/giu, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, 230);
}

function safeSource(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return false;
    return /\.gov\.in$|\.bank\.in$/i.test(host) ||
      stableSources.some(domain => host === domain || host.endsWith('.' + domain));
  } catch {
    return false;
  }
}

function asText(value, length) {
  return load(String(value ?? ''), {}, false).root().text().replace(/\s+/g, ' ').trim().slice(0, length);
}

async function searchApi(query, signal) {
  const braveKey = process.env.BRAVE_SEARCH_API_KEY;
  const firecrawlKey = process.env.FIRECRAWL_API_KEY;
  let raw;
  if (braveKey) {
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.search = new URLSearchParams({ q: query, country: 'IN', count: '12', safesearch: 'moderate' });
    raw = await readUrl(url, signal, { headers: { 'X-Subscription-Token': braveKey, Accept: 'application/json' } });
  } else if (firecrawlKey) {
    raw = await readUrl('https://api.firecrawl.dev/v2/search', signal, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + firecrawlKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: 12, sources: ['web'] }),
    });
  }
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    const items = braveKey ? parsed.web?.results : parsed.data?.web;
    return Array.isArray(items) ? items.filter(item => safeSource(item?.url)).map(item => ({
      title: asText(item.title, 160),
      url: item.url,
      excerpt: asText(item.description || item.snippet, 700),
    })).filter(item => item.title && item.excerpt) : [];
  } catch {
    return [];
  }
}

async function newsSearch(query, signal) {
  const url = new URL('https://news.google.com/rss/search');
  url.search = new URLSearchParams({ q: query + ' when:45d', hl: 'en-IN', gl: 'IN', ceid: 'IN:en' });
  const raw = await readUrl(url, signal);
  if (!raw) return [];
  const xml = load(raw, { xml: true });
  return xml('item').toArray().flatMap(node => {
    const item = xml(node);
    if (!safeSource(item.find('source').attr('url'))) return [];
    const published = new Date(item.find('pubDate').text());
    const age = Date.now() - published;
    if (!Number.isFinite(age) || age < -86_400_000 || age > 45 * 86_400_000) return [];
    const title = asText(item.find('title').text(), 160);
    const link = item.find('link').text().trim();
    if (!title || !/^https:\/\/news\.google\.com\/rss\/articles\/[a-z0-9_-]+(?:\?|$)/i.test(link)) return [];
    return [{ title, url: link, excerpt: `Headline only (${published.toISOString().slice(0, 10)}): ${title}` }];
  });
}

export async function getResearch(chat, intent, signal) {
  const direct = { gold: ibja, repo: rbi, post: postOffice, sbi }[intent];
  if (direct) {
    const html = await readUrl(direct.url, signal);
    if (html) {
      const reply = intent === 'gold' ? liveGold(html, chat)
        : intent === 'repo' ? liveRepo(html, chat.language) : liveDeposit(html, chat, intent);
      if (reply) return { reply };
    }
  }
  const query = searchQuery(chat.messages.at(-1).content, chat.messages.at(-3)?.content);
  if (query.length < 5) return { evidence: [], links: direct ? [direct] : [] };
  const indexed = await searchApi(query, signal);
  const found = indexed.length ? indexed : await newsSearch(query, signal);
  const evidence = [...new Map(found.map(item => [item.title, item])).values()].slice(0, 4)
    .map((item, index) => ({ ...item, id: `web${index + 1}` }));
  const links = [...(direct ? [direct] : []), ...evidence.slice(0, 3).map(({ title, url }) => ({ title, url }))];
  return { evidence: indexed.length ? evidence : [], links, hasHeadlines: !indexed.length && evidence.length > 0 };
}
