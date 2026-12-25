import React from 'react';
import { 
  X, User, Car, Shield, History, Globe, 
  HelpCircle, LogOut, ChevronRight, Star, 
  CreditCard, Bell, Sparkles
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchMode: (mode: 'passenger' | 'driver' | 'admin') => void;
  onOpenHistory: () => void;
  currentMode: 'passenger' | 'driver' | 'admin';
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  onSwitchMode,
  onOpenHistory,
  currentMode
}) => {
  const { user, switchDemoRole } = useAuth();
  const { lang, setLang, t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex animate-in fade-in duration-200">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity" 
      />

      {/* Drawer Content */}
      <div className="relative w-4/5 max-w-xs bg-white h-full shadow-2xl flex flex-col justify-between z-10 animate-in slide-in-from-left duration-300">
        <div>
          {/* Top Profile Header */}
          <div className="p-5 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white relative">
            <button 
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full active:scale-95 transition-transform"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5 mt-2">
              <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xl shadow-lg border-2 border-amber-300">
                {user?.fullName?.charAt(0) || 'O'}
              </div>
              <div className="space-y-0.5">
                <h3 className="font-black text-base leading-tight text-white">
                  {user?.fullName || 'Olimjon Qodirov'}
                </h3>
                <p className="text-xs text-slate-400 font-medium font-mono">
                  {user?.phone || '+998 90 123 45 67'}
                </p>
                <div className="inline-flex items-center gap-1 bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full text-[11px] font-bold mt-1">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>5.00 · Reyting</span>
                </div>
              </div>
            </div>
          </div>

          {/* Mode Switcher Banner (inDrive / Yandex Pro style) */}
          <div className="p-3 bg-amber-50 border-b border-amber-100">
            {currentMode === 'passenger' ? (
              <button
                onClick={async () => {
                  await switchDemoRole('approved_driver');
                  onSwitchMode('driver');
                  onClose();
                }}
                className="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl font-black text-xs flex items-center justify-between shadow-xs active:scale-98 transition-all"
              >
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4" />
                  <span>Haydovchi rejimi (Pro)</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={async () => {
                  await switchDemoRole('passenger');
                  onSwitchMode('passenger');
                  onClose();
                }}
                className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs flex items-center justify-between shadow-xs active:scale-98 transition-all"
              >
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-amber-400" />
                  <span>Yoʻlovchi rejimiga qaytish</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Menu Items */}
          <div className="py-2 divide-y divide-slate-100 text-slate-700 text-sm font-semibold">
            <div className="py-1">
              <button
                onClick={() => {
                  onOpenHistory();
                  onClose();
                }}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <History className="w-5 h-5 text-slate-500" />
                  <span>Safarlar tarixi</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>

              <button
                onClick={() => {
                  alert("Toʻlov turi: Naqd pul. Safar yakunlanganda haydovchiga toʻlanadi.");
                  onClose();
                }}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-slate-500" />
                  <span>Toʻlov usuli</span>
                </div>
                <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  💵 Naqd pul
                </span>
              </button>
            </div>

            <div className="py-1">
              {/* Language Switch */}
              <div className="px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-slate-500" />
                  <span>Ilova tili</span>
                </div>
                <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs font-bold">
                  {(['uz', 'ru', 'en'] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => setLang(l)}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        lang === l ? 'bg-slate-900 text-white font-black' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {l.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Support */}
              <button
                onClick={() => {
                  alert("Qoʻllab-quvvatlash xizmati: 1054 yoki @andijontaxi_support telegram boti");
                  onClose();
                }}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <HelpCircle className="w-5 h-5 text-slate-500" />
                  <span>Yordam va xavfsizlik</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>
            </div>

            {/* Back-office Admin Access */}
            <div className="py-1">
              <button
                onClick={async () => {
                  await switchDemoRole('admin');
                  onSwitchMode('admin');
                  onClose();
                }}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-indigo-600" />
                  <span className="text-slate-900 font-bold">Boshqaruv konsoli (Admin)</span>
                </div>
                <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                  Panel
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-5 border-t border-slate-100 bg-slate-50">
          <div className="text-xs font-bold text-slate-400">
            Taksi Ilovasi v1.2.0 (Mobile)
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Andijon viloyati mahalliy tashuvlari
          </div>
        </div>
      </div>
    </div>
  );
};
