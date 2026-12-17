import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FaEnvelope, FaLock, FaEye, FaEyeSlash, FaArrowLeft } from 'react-icons/fa';
import { authService } from '../../service/authService';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { IS_DEMO, DEMO_ACCOUNTS } from '../../config/demo';

const Login = () => {
  const { t } = useTranslation();
  const navigate  = useNavigate();
  const { login } = useAuth();
  const justRegistered = useLocation().state?.registered;

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');
  const [formData, setFormData]         = useState({ email: '', password: '' });

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const signIn = async (credentials) => {
    setLoading(true);
    setError('');

    try {
      const data = await authService.login(credentials);

      if (data.status === 'success') {
        // AuthContext.login() saves: access_token + user + currentUser (legacy)
        login(data.user, data.access_token);

        const role = data.user.role?.toLowerCase();

        if (role === 'admin' || role === 'staff') {
          // hard reload → AdminLayout mount fresh with full auth state
          window.location.href = '/admin/dashboard';
        } else {
          // customer → hard reload too so that Navbar re-mounts to see currentUser
          window.location.href = '/';
        }
      }
    } catch (err) {
      // Show the message in the current language (the API answers in English)
      if (err.message?.toLowerCase().includes('blocked')) setError(t('auth.blocked'));
      else if (err.message === 'Too Many Attempts.') setError(t('auth.tooMany'));
      else if (err.message === 'Network Error') setError(t('error.network'));
      else if (err.errors) setError(t('auth.checkFields'));
      else if (err.message?.startsWith('There is a technical issue')) setError(t('auth.loginFailed'));
      else setError(t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#FDFDFD] flex items-center justify-center py-20 px-6">
      <div className="max-w-md w-full">

        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-[#2D4A22] font-black text-[10px] uppercase tracking-[0.3em] hover:text-[#F58220] transition-colors mb-12 group"
        >
          <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" /> {t('orderSuccess.backToHome')}
        </button>

        <div className="mb-12">
          <h1 className="text-5xl font-black text-[#2D4A22] uppercase tracking-tighter mb-4">
            {t('auth.signInA')} <span className="text-[#F58220]">{t('auth.signInB')}</span>
          </h1>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.3em]">
            {t('auth.signInSubtitle')}
          </p>
        </div>

        <div className="bg-white border border-gray-100 p-8 md:p-10 shadow-sm rounded-sm">
          <form onSubmit={(e) => { e.preventDefault(); signIn(formData); }} className="space-y-8">

            {justRegistered && !error && (
              <div className="bg-green-50 p-4 border-l-4 border-green-600 text-green-800 text-[10px] font-black uppercase tracking-widest">
                {t('auth.registered')}
              </div>
            )}

            {error && (
              <div className="bg-red-50 p-4 border-l-4 border-red-500 text-red-700 text-[10px] font-black uppercase tracking-widest">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <label className="block text-[10px] font-black text-[#2D4A22] uppercase tracking-[0.2em]">{t('contact.emailAddress')}</label>
              <div className="relative group">
                <FaEnvelope className="absolute left-0 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-[#F58220] transition-colors" size={14} />
                <input
                  type="email" name="email" value={formData.email} onChange={handleChange}
                  placeholder="name@example.com" required
                  className="w-full bg-transparent border-b-2 border-gray-100 py-3 pl-8 text-sm font-bold text-[#2D4A22] outline-none focus:border-[#2D4A22] transition-all placeholder:text-gray-200"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="block text-[10px] font-black text-[#2D4A22] uppercase tracking-[0.2em]">{t('auth.password')}</label>
              </div>
              <div className="relative group">
                <FaLock className="absolute left-0 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-[#F58220] transition-colors" size={14} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password" value={formData.password} onChange={handleChange}
                  placeholder="••••••••" required
                  className="w-full bg-transparent border-b-2 border-gray-100 py-3 pl-8 pr-10 text-sm font-bold text-[#2D4A22] outline-none focus:border-[#2D4A22] transition-all placeholder:text-gray-200"
                />
                <button type="button" onClick={() => setShowPassword(p => !p)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-300 hover:text-[#2D4A22]">
                  {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className={`w-full py-5 text-[11px] font-black uppercase tracking-[0.4em] transition-all shadow-xl active:scale-[0.98]
                ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#2D4A22] hover:bg-[#1e3317] text-white shadow-[#2D4A22]/10'}`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {t('auth.signingIn')}
                </span>
              ) : t('auth.signInNow')}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-gray-50 text-center">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              {t('auth.noAccount')}{' '}
              <Link to="/register" className="text-[#F58220] hover:text-[#2D4A22] font-black ml-2 transition-colors underline underline-offset-4">
                {t('auth.registerFree')}
              </Link>
            </p>
          </div>
        </div>

        {IS_DEMO && (
          <div className="mt-8 py-5 px-6 bg-gray-50 border border-gray-100">
            <p className="text-xs font-bold text-gray-500 text-center mb-4">{t('demo.tryAs')}</p>
            <div className="grid grid-cols-3 gap-3">
              {DEMO_ACCOUNTS.map(({ role, email, password }) => (
                <button
                  key={role} type="button" disabled={loading}
                  onClick={() => { setFormData({ email, password }); signIn({ email, password }); }}
                  className="py-3 bg-white border-2 border-[#2D4A22]/15 text-xs font-black text-[#2D4A22] hover:border-[#F58220] hover:text-[#F58220] transition-colors disabled:opacity-50"
                >
                  {t(`demo.${role}`)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;