import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { IS_DEMO } from '../../config/demo';

/** Above every shop page of the demo, so nobody takes it for a real restaurant. */
const DemoBar = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  if (!IS_DEMO || pathname.startsWith('/admin')) return null;

  return (
    <p className="bg-[#2F5233] px-4 py-2 text-center text-xs font-semibold leading-relaxed text-white print:hidden">
      {t('demo.bar')}
    </p>
  );
};

export default DemoBar;
