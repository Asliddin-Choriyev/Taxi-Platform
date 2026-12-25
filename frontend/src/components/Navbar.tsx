import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Language } from '../i18n/translations';
import { Car, ShieldCheck, User as UserIcon, LogOut, Globe, Sparkles, Navigation } from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  openLoginModal: () => void;
  openRegisterModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  openLoginModal,
  openRegisterModal
}) => {
  const { user, logout, switchDemoRole } = useAuth();
  const { lang, setLang, t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      {/* Pilot Scope Banner */}
      <div className="bg-amber-500 text-slate-950 text-xs py-1 px-3 text-center font-semibold tracking-wide flex items-center justify-center gap-2">
        <Sparkles className="w-3.5 h-3.5" />
        <span>{t('pilotNotice')}</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentTab('passenger')}>
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-md shadow-amber-500/20 text-slate-950">
              <Car className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="text-lg font-black text-slate-900 leading-tight flex items-center gap-1.5">
                {t('appTitle')}
                <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200">
                  Andijon MVP
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">{t('tagline')}</p>
            </div>
          </div>

          {/* Quick Role Switcher (Crucial for Demo and Evaluation) */}
          <div className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => { switchDemoRole('passenger'); setCurrentTab('passenger'); }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                user?.role === 'passenger'
                  ? 'bg-white text-slate-900 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              Yoʻlovchi
            </button>
            <button
              onClick={() => { switchDemoRole('approved_driver'); setCurrentTab('driver'); }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                user?.role === 'driver' && user?.driverProfile?.verificationStatus === 'approved'
                  ? 'bg-emerald-500 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              Haydovchi (Tasdiqlangan)
            </button>
            <button
              onClick={() => { switchDemoRole('pending_driver'); setCurrentTab('driver'); }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                user?.role === 'driver' && user?.driverProfile?.verificationStatus !== 'approved'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              Haydovchi (Kutilmoqda)
            </button>
            <button
              onClick={() => { switchDemoRole('admin'); setCurrentTab('admin'); }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                user?.role === 'admin'
                  ? 'bg-indigo-600 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Maʼmuriyat
            </button>
          </div>

          {/* Right Action: Language & User Profile */}
          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <div className="relative flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-xs font-bold text-slate-700">
              <button
                onClick={() => setLang('uz')}
                className={`px-2 py-1 rounded transition-colors ${lang === 'uz' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'hover:text-slate-950'}`}
              >
                UZ
              </button>
              <button
                onClick={() => setLang('ru')}
                className={`px-2 py-1 rounded transition-colors ${lang === 'ru' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'hover:text-slate-950'}`}
              >
                RU
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded transition-colors ${lang === 'en' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'hover:text-slate-950'}`}
              >
                EN
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:block text-right">
                  <div className="text-xs font-bold text-slate-900">{user.fullName}</div>
                  <div className="text-[11px] text-slate-500">{user.phone}</div>
                </div>
                <button
                  onClick={logout}
                  title="Chiqish"
                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={openLoginModal}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  {t('nav.login')}
                </button>
                <button
                  onClick={openRegisterModal}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg shadow-sm transition-colors"
                >
                  {t('nav.register')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Sub-Navigation Role Switcher */}
        <div className="md:hidden flex items-center justify-around py-2 border-t border-slate-100 text-xs font-semibold">
          <button
            onClick={() => { switchDemoRole('passenger'); setCurrentTab('passenger'); }}
            className={`px-2.5 py-1 rounded-md ${currentTab === 'passenger' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
          >
            Yoʻlovchi
          </button>
          <button
            onClick={() => { switchDemoRole('approved_driver'); setCurrentTab('driver'); }}
            className={`px-2.5 py-1 rounded-md ${currentTab === 'driver' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}
          >
            Haydovchi
          </button>
          <button
            onClick={() => { switchDemoRole('admin'); setCurrentTab('admin'); }}
            className={`px-2.5 py-1 rounded-md ${currentTab === 'admin' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
          >
            Maʼmur
          </button>
        </div>
      </div>
    </header>
  );
};
