export const languages = {
  en: { name: 'English', modelName: 'Indian English', locale: 'en-IN', whisper: 'en' },
  hi: { name: 'हिन्दी', modelName: 'Hindi in Devanagari', locale: 'hi-IN', whisper: 'hi', script: /\p{Script=Devanagari}/u },
  mr: { name: 'मराठी', modelName: 'Marathi in Devanagari', locale: 'mr-IN', whisper: 'mr', script: /\p{Script=Devanagari}/u },
  gu: { name: 'ગુજરાતી', modelName: 'Gujarati in Gujarati script', locale: 'gu-IN', whisper: 'gu', script: /\p{Script=Gujarati}/u },
  ta: { name: 'தமிழ்', modelName: 'Tamil in Tamil script', locale: 'ta-IN', whisper: 'ta', script: /\p{Script=Tamil}/u },
  te: { name: 'తెలుగు', modelName: 'Telugu in Telugu script', locale: 'te-IN', whisper: 'te', script: /\p{Script=Telugu}/u },
  bn: { name: 'বাংলা', modelName: 'Bengali in Bengali script', locale: 'bn-IN', whisper: 'bn', script: /\p{Script=Bengali}/u },
  kn: { name: 'ಕನ್ನಡ', modelName: 'Kannada in Kannada script', locale: 'kn-IN', whisper: 'kn', script: /\p{Script=Kannada}/u },
  ml: { name: 'മലയാളം', modelName: 'Malayalam in Malayalam script', locale: 'ml-IN', whisper: 'ml', script: /\p{Script=Malayalam}/u },
  pa: { name: 'ਪੰਜਾਬੀ', modelName: 'Punjabi in Gurmukhi script', locale: 'pa-IN', whisper: 'pa', script: /\p{Script=Gurmukhi}/u },
  or: { name: 'ଓଡ଼ିଆ', modelName: 'Odia in Odia script', locale: 'or-IN', script: /\p{Script=Oriya}/u },
};

export function hasLanguage(value) {
  return typeof value === 'string' && Object.hasOwn(languages, value);
}
