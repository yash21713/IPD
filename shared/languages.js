export const languages = {
  en: { name: 'English', modelName: 'Indian English', locale: 'en-IN', voice: 'en', whisper: 'en' },
  hi: { name: 'हिन्दी', modelName: 'Hindi in Devanagari', locale: 'hi-IN', voice: 'hi', whisper: 'hi' },
  mr: { name: 'मराठी', modelName: 'Marathi in Devanagari', locale: 'mr-IN', voice: 'mr', whisper: 'mr' },
};

export function hasLanguage(value) {
  return typeof value === 'string' && Object.hasOwn(languages, value);
}
