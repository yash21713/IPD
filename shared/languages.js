export const languages = {
  en: { name: 'English', modelName: 'Indian English', locale: 'en-IN', whisper: 'en' },
  hi: { name: 'हिन्दी', modelName: 'Hindi in Devanagari', locale: 'hi-IN', whisper: 'hi' },
  mr: { name: 'मराठी', modelName: 'Marathi in Devanagari', locale: 'mr-IN', whisper: 'mr' },
};

export function hasLanguage(value) {
  return typeof value === 'string' && Object.hasOwn(languages, value);
}
