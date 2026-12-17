import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Shown when a demo account tries something only a real account may do. */
const DemoNotice = () => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer;
    const show = () => {
      setVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), 5000);
    };
    window.addEventListener('demoBlocked', show);
    return () => {
      window.removeEventListener('demoBlocked', show);
      clearTimeout(timer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] w-[calc(100%-2rem)] max-w-md rounded-2xl shadow-xl px-5 py-4 bg-[#1E2A2E] text-white text-sm font-bold leading-relaxed"
    >
      {t('demo.blocked')}
    </div>
  );
};

export default DemoNotice;
