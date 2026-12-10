import { regionalGuides } from './regional-guides.js';

export const sources = {
  janDhan: { title: 'PM Jan Dhan Yojana', url: 'https://pmjdy.gov.in/scheme' },
  upi: { title: 'NPCI · UPI help', url: 'https://www.npci.org.in/what-we-do/upi/faqs' },
  safety: { title: 'RBI · Safe digital banking', url: 'https://www.rbi.org.in/scripts/FS_PressRelease.aspx?prid=53185' },
  fraud: { title: 'National Cyber Crime Reporting Portal', url: 'https://www.cybercrime.gov.in/' },
  schemes: { title: 'Government of India · myScheme', url: 'https://www.myscheme.gov.in/' },
  kyc: { title: 'RBI · KYC guidance', url: 'https://rbi.org.in/commonman/English/Scripts/FAQs.aspx?Id=3782' },
  rbi: { title: 'Reserve Bank of India', url: 'https://www.rbi.org.in/' },
  complaint: { title: 'RBI · Complaint Management System', url: 'https://cms.rbi.org.in/' },
};

export const topics = ['account', 'upi', 'schemes', 'safety'];

export const guides = {
  account: {
    sources: ['janDhan', 'kyc'],
    keywords: /\b(savings account|bank account|jan[ -]?dhan|pmjdy|kyc|zero[ -]?balance)\b|जन\s*धन|जनधन|बचत खात|बैंक खात|बँक खात|केवाईसी|केवायसी/iu,
    facts: 'PMJDY provides a basic savings account to people without another bank account, through a branch or Bank Mitra. It has no minimum balance requirement (janDhan). KYC is a bank identity and address check. A bank or Bank Mitra can explain the documents accepted for the specific situation (kyc). Avoid universal lists of documents.',
    en: 'If you do not have a bank account, ask a bank branch or Bank Mitra about a Jan Dhan account. It is a basic savings account with no minimum balance. Ask which documents you can bring before you travel.',
    hi: 'अगर आपका बैंक खाता नहीं है, तो बैंक शाखा या बैंक मित्र से जन धन खाते के बारे में पूछें। इस बचत खाते में न्यूनतम रकम रखना ज़रूरी नहीं है। जाने से पहले पूछ लें कि कौन से कागज़ ले जाने हैं।',
    mr: 'तुमचे बँक खाते नसेल, तर बँक शाखेत किंवा बँक मित्राकडे जन धन खात्याबद्दल विचारा. या बचत खात्यात किमान रक्कम ठेवावी लागत नाही. जाण्याआधी कोणती कागदपत्रे लागतील ते विचारा.',
  },
  upi: {
    sources: ['upi', 'safety'],
    keywords: /\b(upi|qr code|digital payment)\b|यूपीआय|यूपीआई|यूपीआइ|क्यू\s*आर|क्यूआर|ऑनलाइन पेमेंट/iu,
    facts: 'UPI lets people pay from a linked bank account. In a UPI app, check the recipient name and amount before authorising a payment. Never share a UPI PIN. A UPI PIN is not needed to receive money. For a failed payment check the app status before retrying and contact the bank or app support.',
    en: 'UPI lets you send money from your bank account using a payment app. Check the name and amount before paying. You never need to enter a UPI PIN to receive money.',
    hi: 'यूपीआई से आप पेमेंट ऐप के ज़रिए अपने बैंक खाते से पैसे भेज सकते हैं। पैसे भेजने से पहले नाम और रकम जाँचें। पैसे पाने के लिए यूपीआई पिन डालने की ज़रूरत नहीं होती।',
    mr: 'यूपीआयने पेमेंट अ‍ॅपमधून बँक खात्यातील पैसे पाठवता येतात. पैसे पाठवण्यापूर्वी नाव आणि रक्कम तपासा. पैसे मिळवण्यासाठी यूपीआय पिन टाकावा लागत नाही.',
  },
  schemes: {
    sources: ['schemes', 'janDhan'],
    keywords: /\b(schemes?|subsidy|government benefits?|pension yojana|pm[ -]?kisan)\b|योजना|अनुदान|सरकारी मदत|पीएम\s*किसान/iu,
    facts: 'The government myScheme portal helps people find government schemes and check official eligibility and application steps. PMJDY is a financial inclusion scheme for people without a bank account. Do not assume that a person qualifies or state benefit amounts from memory.',
    en: 'You can look for government schemes on myScheme. Start with your state and what you need, such as farming support, a pension, or a bank account. Check the scheme page for who can apply and what papers you need.',
    hi: 'सरकारी योजनाएँ खोजने के लिए माई स्कीम पोर्टल का इस्तेमाल करें। अपना राज्य और ज़रूरत चुनें, जैसे खेती की मदद, पेंशन या बैंक खाता। योजना के पेज पर देखें कि कौन आवेदन कर सकता है और कौन से कागज़ चाहिए।',
    mr: 'सरकारी योजना शोधण्यासाठी मायस्कीम पोर्टल वापरा. तुमचे राज्य आणि गरज निवडा, जसे शेतीसाठी मदत, पेन्शन किंवा बँक खाते. अर्ज कोण करू शकतो आणि कोणती कागदपत्रे लागतात ते योजनेच्या पानावर पाहा.',
  },
  safety: {
    sources: ['safety', 'fraud'],
    keywords: /\b(scam|fraud|fraudulent|phishing|otp|stolen|1930|cheat(?:ed)?|suspicious)\b|फसवणूक|ठगी|धोखा|धोखाधड़ी|ओटीपी|फ्रॉड|स्कैम/iu,
    facts: 'Never disclose an OTP, PIN, or password. If money was lost or a transfer was unauthorized, immediately contact your bank using its official number, call 1930 in India, and report on the National Cyber Crime Reporting Portal. Do not promise recovery.',
    en: 'Keep your OTP, PIN and password to yourself. If you lost money or see a payment you did not make, contact your bank using its official number and call 1930 right away. You can also report it on the cybercrime portal.',
    hi: 'अपना ओटीपी, पिन और पासवर्ड किसी को न बताएं। अगर पैसे चले गए हैं या कोई ऐसा भुगतान दिखे जो आपने नहीं किया, तो अपने बैंक के आधिकारिक नंबर पर संपर्क करें और तुरंत 1930 पर कॉल करें। साइबर अपराध पोर्टल पर भी शिकायत कर सकते हैं।',
    mr: 'तुमचा ओटीपी, पिन आणि पासवर्ड कोणालाही सांगू नका. पैसे गेले असतील किंवा तुम्ही न केलेले पेमेंट दिसले, तर बँकेच्या अधिकृत क्रमांकावर संपर्क करा आणि लगेच 1930 वर फोन करा. सायबर गुन्हे पोर्टलवरही तक्रार करू शकता.',
  },
};

for (const [language, answers] of Object.entries(regionalGuides)) {
  for (const [topic, answer] of Object.entries(answers)) guides[topic][language] = answer;
}

export const notices = {
  support: {
    en: 'You can leave a message for demo staff and read their reply here. Keep real account numbers, PINs and OTPs private.',
    hi: 'डेमो कर्मचारी के लिए संदेश छोड़ें और जवाब यहीं देखें। असली खाता नंबर, पिन और ओटीपी साझा न करें।',
    mr: 'डेमो कर्मचाऱ्यासाठी संदेश ठेवा आणि उत्तर इथे पाहा. खरा खाते क्रमांक, पिन आणि ओटीपी शेअर करू नका.',
  },
  schemeFinder: {
    en: 'Use the scheme finder to narrow the guides by your goal. Each guide links to the official eligibility and application details.',
    hi: 'अपने लक्ष्य के हिसाब से योजनाएँ खोजें। हर गाइड में पात्रता और आवेदन की सरकारी जानकारी का लिंक है।',
    mr: 'तुमच्या गरजेनुसार योजना शोधा. प्रत्येक मार्गदर्शकात पात्रता व अर्जासाठी अधिकृत दुवा आहे.',
  },
  quiz: {
    en: 'Try three short questions about keeping your account and money safe. You can listen to the questions and answers.',
    hi: 'अपना खाता और पैसा सुरक्षित रखने के लिए तीन छोटे सवाल आज़माएँ। सवाल और जवाब सुन भी सकते हैं।',
    mr: 'खाते आणि पैसे सुरक्षित ठेवण्यावर तीन छोटे प्रश्न सोडवा. प्रश्न आणि उत्तरे ऐकता येतात.',
  },
  projection: {
    en: 'I opened the savings calculator with the details from your question. Change the time or amounts to see how the estimate changes.',
    hi: 'मैंने आपके सवाल की जानकारी बचत कैलकुलेटर में भर दी है। अनुमान कैसे बदलता है, यह देखने के लिए समय या रकम बदलें।',
    mr: 'तुमच्या प्रश्नातील माहिती बचत गणकात भरली आहे. अंदाज कसा बदलतो ते पाहण्यासाठी कालावधी किंवा रक्कम बदला.',
  },
  demo: {
    en: 'You can check a sample balance or practise making payments in the demo bank. It uses pretend money. For your own account, use your bank’s official app or branch.',
    hi: 'डेमो बैंक में नमूना बैलेंस देखें या भुगतान का अभ्यास करें। इसमें काल्पनिक पैसे हैं। अपने खाते के लिए बैंक का आधिकारिक ऐप इस्तेमाल करें या शाखा जाएँ।',
    mr: 'डेमो बँकेत नमुना शिल्लक पाहा किंवा पेमेंटचा सराव करा. यात काल्पनिक पैसे आहेत. स्वतःच्या खात्यासाठी बँकेचे अधिकृत अ‍ॅप वापरा किंवा शाखेत जा.',
  },
  liveLinks: {
    en: 'I found these recent reports. For the exact rate, fee, or rule, check the official provider before making a decision.',
    hi: 'मुझे ये हाल की खबरें मिलीं। सही दर, शुल्क या नियम के लिए फैसला लेने से पहले आधिकारिक स्रोत देखें।',
    mr: 'मला या अलीकडच्या बातम्या सापडल्या. नेमका दर, शुल्क किंवा नियम जाणून घेण्यासाठी निर्णयापूर्वी अधिकृत स्रोत पाहा.',
  },
  liveUnavailable: {
    en: 'I couldn’t verify a current answer from the sources I checked. Use the links below for the latest published information.',
    hi: 'जिन स्रोतों को मैंने देखा, उनसे ताज़ा जवाब की पुष्टि नहीं हो पाई। नई जानकारी के लिए नीचे दिए गए लिंक देखें।',
    mr: 'तपासलेल्या स्रोतांमधून सध्याच्या माहितीची खात्री झाली नाही. नव्या माहितीसाठी खालील दुवे उघडा.',
  },
  unavailable: {
    en: 'I couldn’t answer that right now. Try again or choose a banking topic.',
    hi: 'अभी मैं इसका जवाब नहीं दे पाया। फिर से कोशिश करें या कोई बैंकिंग विषय चुनें।',
    mr: 'आत्ता उत्तर देता आले नाही. पुन्हा प्रयत्न करा किंवा बँकिंगचा विषय निवडा.',
  },
  current: {
    en: 'Please check the official page or ask your bank for the latest rates, fees, or rules. If you tell me which scheme or bank you mean, I can help you understand what to look for.',
    hi: 'ताज़ा दरें, शुल्क या नियम आधिकारिक वेबसाइट पर देखें या अपने बैंक से पूछें। अगर आप योजना या बैंक का नाम बताएँ, तो मैं समझा सकता हूँ कि क्या देखना है।',
    mr: 'नवीन दर, शुल्क किंवा नियम अधिकृत संकेतस्थळावर पाहा किंवा तुमच्या बँकेला विचारा. योजना किंवा बँकेचे नाव सांगितले, तर काय पाहायचे ते मी समजावून सांगेन.',
  },
  private: {
    en: 'Use your bank’s official app, branch or Bank Mitra to check your account or move money. I can explain the steps here. Keep your PIN and OTP private.',
    hi: 'खाता देखने या पैसे भेजने के लिए अपने बैंक के आधिकारिक ऐप, शाखा या बैंक मित्र का इस्तेमाल करें। मैं यहाँ इसके तरीके समझा सकता हूँ। अपना पिन और ओटीपी अपने पास रखें।',
    mr: 'खाते पाहण्यासाठी किंवा पैसे पाठवण्यासाठी बँकेचे अधिकृत अ‍ॅप, शाखा किंवा बँक मित्र वापरा. मी इथे त्या पायऱ्या समजावून सांगू शकतो. तुमचा पिन आणि ओटीपी गुप्त ठेवा.',
  },
};

export function references(ids) {
  return [...new Set(ids)].map(id => sources[id]);
}
