import React from 'react';
import { Compass, Clock, User, Sparkles } from 'lucide-react';

interface MobileBottomNavProps {
  currentTab: string;
  onChangeTab: (tab: string) => void;
  onOpenDrawer: () => void;
  hasActiveRide?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onChangeTab,
  onOpenDrawer,
  hasActiveRide
}) => {
  const triggerHaptic = () => {
    if (navigator.vibrate) {
      navigator.vibrate(12);
    }
  };

  const navItems = [
    {
      id: 'passenger',
      label: 'Safar',
      icon: Compass,
      badge: hasActiveRide ? 'Faol' : undefined,
      badgeColor: 'bg-emerald-500'
    },
    {
      id: 'history',
      label: 'Safarlarim',
      icon: Clock
    },
    {
      id: 'profile',
      label: 'Profil',
      icon: User,
      isAction: true
    }
  ];

  return (
    <nav className="w-full bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-4 py-2 flex items-center justify-around z-40 select-none shadow-[0_-4px_25px_rgba(0,0,0,0.06)]">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;

        return (
          <button
            key={item.id}
            onClick={() => {
              triggerHaptic();
              if (item.isAction) {
                onOpenDrawer();
              } else {
                onChangeTab(item.id);
              }
            }}
            className={`flex-1 py-1 px-2 rounded-2xl flex flex-col items-center justify-center transition-all relative ${
              isActive
                ? 'text-slate-950 font-black scale-105'
                : 'text-slate-400 hover:text-slate-700 font-bold'
            }`}
          >
            <div className="relative">
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5] text-amber-500' : 'stroke-2'}`} />
              {item.badge && (
                <span className={`absolute -top-1 -right-2 ${item.badgeColor} text-white text-[9px] font-black px-1.5 py-0.2 rounded-full ring-2 ring-white animate-pulse`}>
                  {item.badge}
                </span>
              )}
            </div>
            <span className={`text-[11px] mt-1 tracking-tight ${isActive ? 'font-black text-slate-950' : 'font-semibold text-slate-500'}`}>
              {item.label}
            </span>
            {isActive && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-0.5" />
            )}
          </button>
        );
      })}
    </nav>
  );
};
