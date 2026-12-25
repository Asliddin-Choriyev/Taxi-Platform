import React from 'react';
import { Menu, MapPin, ShieldAlert, Sparkles } from 'lucide-react';

interface MobileHeaderProps {
  onOpenDrawer: () => void;
  currentAddress?: string;
  isDriverMode?: boolean;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  onOpenDrawer,
  currentAddress = 'Poytugʻ markazi',
  isDriverMode = false
}) => {
  return (
    <div className="absolute top-11 left-0 right-0 z-30 px-3 flex items-center justify-between pointer-events-none">
      {/* 1. Hamburger Menu Button */}
      <button
        onClick={onOpenDrawer}
        className="pointer-events-auto w-11 h-11 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/80 flex items-center justify-center text-slate-800 hover:text-slate-950 active:scale-90 transition-all duration-200"
        aria-label="Menyu"
      >
        <Menu className="w-5 h-5 text-slate-800" />
      </button>

      {/* 2. Floating Current Address / Status Pill */}
      <div className="pointer-events-auto max-w-[210px] px-3.5 py-2 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/80 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
        <span className="text-xs font-bold text-slate-800 truncate">
          {currentAddress}
        </span>
      </div>

      {/* 3. Safety / Quick SOS Button */}
      <button
        onClick={() => alert("Favqulodda xizmat (102 / 103) va dispecherga ulanish: 1054")}
        className="pointer-events-auto w-11 h-11 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/80 flex items-center justify-center text-slate-700 hover:text-rose-600 active:scale-90 transition-all duration-200"
        title="Xavfsizlik"
      >
        <ShieldAlert className="w-5 h-5 text-slate-700 hover:text-rose-600" />
      </button>
    </div>
  );
};
