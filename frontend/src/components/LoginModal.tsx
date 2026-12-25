import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { X, LogIn, Sparkles, Shield, Car, User } from 'lucide-react';

interface LoginModalProps {
  onClose: () => void;
  openRegister: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onClose, openRegister }) => {
  const { login, switchDemoRole } = useAuth();
  const [phone, setPhone] = useState('+998909876543');
  const [password, setPassword] = useState('PassengerPass123!');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const res = await login(phone, password);
    setIsSubmitting(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || 'Kirishda xatolik yuz berdi');
    }
  };

  const handleQuickDemo = async (role: 'passenger' | 'approved_driver' | 'pending_driver' | 'admin') => {
    setIsSubmitting(true);
    setError(null);
    await switchDemoRole(role);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-black text-slate-900 mb-1">
          Tizimga kirish
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          Andijon taksi agregatori platformasiga xush kelibsiz
        </p>

        {/* Quick Demo Switchers */}
        <div className="mb-5 bg-amber-50/70 p-3.5 rounded-2xl border border-amber-200">
          <div className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Sinov va Tekshirish uchun 1-bosishda kirish:
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
            <button
              onClick={() => handleQuickDemo('passenger')}
              className="py-1.5 px-2 bg-white text-slate-800 rounded-lg border border-slate-200 shadow-2xs hover:bg-slate-50 transition-colors flex items-center gap-1"
            >
              <User className="w-3.5 h-3.5 text-slate-600" />
              Yoʻlovchi (Olimjon)
            </button>
            <button
              onClick={() => handleQuickDemo('approved_driver')}
              className="py-1.5 px-2 bg-emerald-600 text-white rounded-lg shadow-2xs hover:bg-emerald-700 transition-colors flex items-center gap-1"
            >
              <Car className="w-3.5 h-3.5" />
              Haydovchi (Rustam)
            </button>
            <button
              onClick={() => handleQuickDemo('pending_driver')}
              className="py-1.5 px-2 bg-amber-500 text-slate-950 rounded-lg shadow-2xs hover:bg-amber-600 transition-colors flex items-center gap-1"
            >
              <Car className="w-3.5 h-3.5" />
              Haydovchi (Kutilayotgan)
            </button>
            <button
              onClick={() => handleQuickDemo('admin')}
              className="py-1.5 px-2 bg-indigo-600 text-white rounded-lg shadow-2xs hover:bg-indigo-700 transition-colors flex items-center gap-1"
            >
              <Shield className="w-3.5 h-3.5" />
              Bosh Maʼmur (Admin)
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 text-xs font-semibold text-rose-700 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Telefon raqam</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998901234567"
              className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Parol</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Parolni kiriting..."
              className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            <LogIn className="w-4 h-4" />
            {isSubmitting ? 'Kirilmoqda...' : 'Kirish'}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-slate-500">
          Hisobingiz yoʻqmi?{' '}
          <button
            onClick={() => { onClose(); openRegister(); }}
            className="font-bold text-amber-600 hover:underline"
          >
            Roʻyxatdan oʻtish
          </button>
        </div>
      </div>
    </div>
  );
};
