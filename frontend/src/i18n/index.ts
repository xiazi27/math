import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import zh from './zh.json';
import en from './en.json';

const savedLang = localStorage.getItem('app-lang') || 'zh';

i18n.use(initReactI18next).init({
  resources: { zh: { translation: zh }, en: { translation: en } },
  lng: savedLang,
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
});

export function switchLang(lang: 'zh' | 'en') {
  i18n.changeLanguage(lang);
  localStorage.setItem('app-lang', lang);
}

export function getCurrentLang(): 'zh' | 'en' {
  return (localStorage.getItem('app-lang') as 'zh' | 'en') || 'zh';
}

export default i18n;
