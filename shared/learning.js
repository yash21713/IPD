export const schemes = [
  {
    id: 'jan-dhan', goal: 'account', url: 'https://pmjdy.gov.in/scheme',
    en: ['Jan Dhan account', 'A basic bank account for people without a bank account. There is no minimum balance. Ask a bank branch or Bank Mitra about opening one.'],
    hi: ['जन धन खाता', 'जिनके पास बैंक खाता नहीं है, उनके लिए बुनियादी खाता। न्यूनतम रकम रखने की ज़रूरत नहीं है। खाता खोलने के लिए बैंक शाखा या बैंक मित्र से पूछें।'],
    mr: ['जन धन खाते', 'बँक खाते नसलेल्या लोकांसाठी मूलभूत खाते. किमान शिल्लक ठेवण्याची गरज नाही. खाते उघडण्यासाठी शाखेत किंवा बँक मित्राकडे चौकशी करा.'],
  },
  {
    id: 'pm-kisan', goal: 'farm', url: 'https://pmkisan.gov.in/?AspxAutoDetectCookieSupport=1',
    en: ['PM-KISAN', 'Income support for eligible landholding farmer families. Check the exceptions and registration steps on the official portal or ask your local agriculture office.'],
    hi: ['पीएम किसान', 'पात्र भूमिधारक किसान परिवारों को आय सहायता। छूट और पंजीकरण की शर्तें सरकारी पोर्टल पर देखें या कृषि कार्यालय से पूछें।'],
    mr: ['पीएम किसान', 'पात्र जमीनधारक शेतकरी कुटुंबांना उत्पन्नासाठी मदत. अपवाद व नोंदणीची प्रक्रिया अधिकृत संकेतस्थळावर पाहा किंवा कृषी कार्यालयात विचारा.'],
  },
  {
    id: 'apy', goal: 'retirement', ages: ['18-40'], url: 'https://pfrda.org.in/web/pfrda/schemes/atal-pension-yojana-apy',
    en: ['Atal Pension Yojana', 'A pension scheme with regular contributions for eligible people aged 18 to 40. Income-tax payers are excluded from new enrolments. Check the full rules before joining.'],
    hi: ['अटल पेंशन योजना', '18 से 40 वर्ष के पात्र लोगों के लिए नियमित योगदान वाली पेंशन योजना। आयकर देने वाले नए सदस्य नहीं बन सकते। जुड़ने से पहले पूरी शर्तें देखें।'],
    mr: ['अटल पेन्शन योजना', '१८ ते ४० वर्षांच्या पात्र लोकांसाठी नियमित हप्ता भरायची पेन्शन योजना. आयकरदाते नव्याने सहभागी होऊ शकत नाहीत. आधी संपूर्ण अटी पाहा.'],
  },
  {
    id: 'scss', goal: 'retirement', ages: ['60+'], url: 'https://www.indiapost.gov.in/banking-services/savings',
    en: ['Senior Citizens Savings Scheme', 'A savings option mainly for people aged 60 or older. Check the current interest and rules with the post office before opening an account.'],
    hi: ['वरिष्ठ नागरिक बचत योजना', 'मुख्यतः 60 वर्ष या उससे अधिक उम्र के लोगों के लिए बचत योजना। खाता खोलने से पहले डाकघर में मौजूदा ब्याज और नियम जानें।'],
    mr: ['ज्येष्ठ नागरिक बचत योजना', 'मुख्यतः ६० वर्षे व त्यापेक्षा जास्त वयाच्या लोकांसाठी बचत योजना. खाते उघडण्यापूर्वी टपाल कार्यालयात सध्याचे व्याज व नियम विचारा.'],
  },
  {
    id: 'sukanya', goal: 'child', url: 'https://www.indiapost.gov.in/banking-services/savings',
    en: ['Sukanya Samriddhi', 'A parent or guardian can ask about opening this savings account for an eligible girl under 10. Check the deposit, withdrawal and maturity rules with India Post.'],
    hi: ['सुकन्या समृद्धि', 'अभिभावक 10 वर्ष से कम उम्र की पात्र बच्ची के लिए यह बचत खाता खोलने के बारे में पूछ सकते हैं। जमा, निकासी और परिपक्वता के नियम डाकघर से जानें।'],
    mr: ['सुकन्या समृद्धी', '१० वर्षांखालील पात्र मुलीसाठी पालक हे बचत खाते उघडण्याबद्दल विचारू शकतात. ठेव, पैसे काढणे व मुदतपूर्तीचे नियम टपाल कार्यालयात विचारा.'],
  },
];

export function matchSchemes(goal, age = '') {
  return schemes.filter(scheme => (!goal || scheme.goal === goal) && (!age || !scheme.ages || scheme.ages.includes(age)));
}

export const quiz = [
  {
    correct: 1,
    en: ['A caller says they are from your bank and asks for your OTP. What do you do?', ['Read it to them', 'Hang up and call your bank’s official number'], 'Keep the OTP private. Use your bank’s official number if you want to check the call.'],
    hi: ['कोई बैंक से होने का दावा करके आपका ओटीपी माँगता है। क्या करेंगे?', ['उसे ओटीपी बताएं', 'कॉल काटकर बैंक के आधिकारिक नंबर पर फोन करें'], 'ओटीपी अपने पास रखें। कॉल की जाँच के लिए बैंक का आधिकारिक नंबर इस्तेमाल करें।'],
    mr: ['कोणी बँकेतून बोलत असल्याचे सांगून ओटीपी मागतो. तुम्ही काय कराल?', ['त्याला ओटीपी सांगा', 'फोन ठेवून बँकेच्या अधिकृत क्रमांकावर फोन करा'], 'ओटीपी स्वतःजवळ ठेवा. कॉल तपासण्यासाठी बँकेचा अधिकृत क्रमांक वापरा.'],
  },
  {
    correct: 0,
    en: ['Someone sends a UPI request and asks for your PIN to give you money. What should you do?', ['Decline the request', 'Enter the PIN to receive money'], 'A UPI PIN authorises a payment from you. You can receive money without entering it.'],
    hi: ['कोई आपको पैसे देने के लिए यूपीआई अनुरोध भेजता है और पिन माँगता है। क्या करेंगे?', ['अनुरोध अस्वीकार करें', 'पैसे लेने के लिए पिन डालें'], 'यूपीआई पिन से आपके खाते से भुगतान होता है। पैसे पाने के लिए पिन डालने की ज़रूरत नहीं।'],
    mr: ['पैसे देण्यासाठी कोणी यूपीआय विनंती पाठवून पिन मागतो. तुम्ही काय कराल?', ['विनंती नाकारा', 'पैसे घेण्यासाठी पिन टाका'], 'यूपीआय पिन टाकल्याने तुमच्याकडून पेमेंट होते. पैसे मिळवण्यासाठी पिन लागत नाही.'],
  },
  {
    correct: 1,
    en: ['You see a payment you didn’t make. What should you do first?', ['Wait a few days', 'Contact your bank and report it promptly'], 'Call your bank on its official number and contact the national cybercrime helpline on 1930.'],
    hi: ['आपको ऐसा भुगतान दिखता है जो आपने नहीं किया। पहले क्या करेंगे?', ['कुछ दिन इंतज़ार करें', 'तुरंत बैंक से संपर्क करके शिकायत करें'], 'बैंक के आधिकारिक नंबर और राष्ट्रीय साइबर अपराध हेल्पलाइन 1930 पर फोन करें।'],
    mr: ['तुम्ही न केलेले पेमेंट दिसते. तुम्ही आधी काय कराल?', ['काही दिवस वाट पाहा', 'बँकेशी संपर्क साधून लगेच तक्रार करा'], 'बँकेच्या अधिकृत क्रमांकावर फोन करा आणि १९३० या राष्ट्रीय सायबर गुन्हे हेल्पलाइनशी संपर्क साधा.'],
  },
];
