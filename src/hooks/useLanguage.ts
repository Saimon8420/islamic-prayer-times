import { useEffect } from 'react';
import { useStore } from '../store/useStore';

export function useLanguageEffect() {
  const language = useStore((state) => state.language);

  useEffect(() => {
    const html = document.documentElement;

    // Clean up any previously set attributes/classes
    html.removeAttribute('dir');
    html.setAttribute('lang', language);
    document.body.classList.remove('lang-bn', 'lang-ar');

    if (language === 'ar') {
      html.setAttribute('dir', 'rtl');
      document.body.classList.add('lang-ar');
    } else if (language === 'bn') {
      document.body.classList.add('lang-bn');
    }
  }, [language]);
}
