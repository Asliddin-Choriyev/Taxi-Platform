import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { X, UserPlus, Car, User } from 'lucide-react';

interface RegisterModalProps {
  onClose: () => void;
  openLogin: () => void;
}

export const RegisterModal: React.FC<RegisterModalProps> = ({ onClose, openLogin }) => {
  const { registerPassenger, registerDriver } = useAuth();
  const [role, setRole] = useState<'passenger' | 'driver'>('passenger');

  // Common
  const [phone, setPhone] = useState('+9989');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');

  // Driver specifics
  const [licenseNumber, setLicenseNumber] = useState('');
  const [make, setMake] = useState('Chevrolet');
  const [model, setModel] = useState('Cobalt');
  const [color, setColor] = useState('Oq');
  const [plateNumber, setPlateNumber] = useState('60 A ');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    let res;
    if (role === 'passenger') {
      res = await registerPassenger({
        phone: phone.trim(),
        fullName: fullName.trim(),
        password,
        language: 'uz'
      });
    } else {
      res = await registerDriver({
        phone: phone.trim(),
        fullName: fullName.trim(),
        password,
        licenseNumber: licenseNumber.trim(),
        make: make.trim(),
        model: model.trim(),
        color: color.trim(),
        plateNumber: plateNumber.trim(),
        serviceAreaId: 'area_poytug'
      });
    }

    setIsSubmitting(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || 'Roʻyxatdan oʻtishda xatolik yuz berdi');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 my-8 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-black text-slate-900 mb-1">
          Roʻyxatdan oʻtish
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Quyidagi maʼlumotlarni toʻldirib hisob oching
        </p>

        {/* Role Toggle */}
        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl mb-4 text-xs font-bold">
          <button
            type="button"
            onClick={() => setRole('passenger')}
            className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              role === 'passenger'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
            Yoʻlovchi
          </button>
          <button
            type="button"
            onClick={() => setRole('driver')}
            className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              role === 'driver'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Car className="w-4 h-4" />
            Haydovchi
          </button>
        </div>

        {error && (
          <div className="mb-4 text-xs font-semibold text-rose-700 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Ism va familiya</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Sardor Rahimov"
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Telefon raqam (+998...)</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998901234567"
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Parol</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kamida 6 ta belgi..."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>

          {/* Driver specific vehicle inputs */}
          {role === 'driver' && (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                Avtomobil va Hujjat maʼlumotlari
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Haydovchilik guvohnomasi raqami</label>
                <input
                  type="text"
                  required
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="AA 1234567"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rusumi (Model)</label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Cobalt, Lacetti..."
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rangi</label>
                  <input
                    type="text"
                    required
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Oq, Kumush..."
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Davlat raqami</label>
                <input
                  type="text"
                  required
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  placeholder="60 A 123 AA"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold uppercase focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-4"
          >
            <UserPlus className="w-4 h-4" />
            {isSubmitting ? 'Yaratilmoqda...' : 'Roʻyxatdan oʻtish'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-500">
          Hisobingiz bormi?{' '}
          <button
            onClick={() => { onClose(); openLogin(); }}
            className="font-bold text-amber-600 hover:underline"
          >
            Kirish
          </button>
        </div>
      </div>
    </div>
  );
};
