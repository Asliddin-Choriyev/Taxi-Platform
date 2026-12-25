import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { SocketProvider, useSocket } from './contexts/SocketContext';
import { MobileFrame } from './components/MobileFrame';
import { MobileStatusBar } from './components/MobileStatusBar';
import { MobileHeader } from './components/MobileHeader';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileDrawer } from './components/MobileDrawer';
import { PassengerMobileView } from './pages/passenger/PassengerMobileView';
import { DriverMobileView } from './pages/driver/DriverMobileView';
import { HistoryMobileView } from './pages/history/HistoryMobileView';
import { AdminMobileView } from './pages/admin/AdminMobileView';
import { LoginModal } from './components/LoginModal';
import { RegisterModal } from './components/RegisterModal';

const AppContent: React.FC = () => {
  const { user, switchDemoRole } = useAuth();
  const { lang } = useLanguage();
  const { lastMessage } = useSocket();

  // Mode: 'passenger' (Default consumer app) | 'driver' (Yandex Pro style) | 'admin' (Back-office console)
  const [currentMode, setCurrentMode] = useState<'passenger' | 'driver' | 'admin'>('passenger');
  const [passengerTab, setPassengerTab] = useState<'passenger' | 'history'>('passenger');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [hasActiveRide, setHasActiveRide] = useState<boolean>(false);

  // Listen to socket ride updates for badges
  useEffect(() => {
    if (lastMessage?.type === 'ride_status_change') {
      if (['driver_assigned', 'driver_en_route', 'driver_arrived', 'in_progress'].includes(lastMessage.status)) {
        setHasActiveRide(true);
      } else {
        setHasActiveRide(false);
      }
    }
  }, [lastMessage]);

  const handleReorder = (pickup: any, dest: any) => {
    setPassengerTab('passenger');
  };

  return (
    <MobileFrame>
      {/* 1. Universal Smartphone Status Bar (Clock, 98% Battery, Cellular/Wi-Fi) */}
      <MobileStatusBar />

      {/* 2. Main Screen Layout */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        {/* PASSENGER EXPERIENCE (Default) */}
        {currentMode === 'passenger' && (
          <>
            {/* Minimalist Floating Header over Map (Only on main map tab) */}
            {passengerTab === 'passenger' && (
              <MobileHeader
                onOpenDrawer={() => setIsDrawerOpen(true)}
                currentAddress="Poytugʻ markazi"
              />
            )}

            {/* Passenger View Content */}
            <div className="flex-1 relative overflow-hidden flex flex-col">
              {passengerTab === 'passenger' ? (
                <PassengerMobileView />
              ) : (
                <div className="flex-1 flex flex-col bg-slate-50">
                  {/* Clean History Header */}
                  <div className="p-4 bg-white border-b border-slate-200/80 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-black text-slate-900">Safarlar tarixi</h2>
                      <p className="text-xs text-slate-500">Barcha yakunlangan safarlaringiz</p>
                    </div>
                    <button
                      onClick={() => setPassengerTab('passenger')}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                    >
                      ← Xaritaga
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <HistoryMobileView onReorder={handleReorder} />
                  </div>
                </div>
              )}
            </div>

            {/* Clean Consumer Bottom Navigation: Safar | Safarlarim | Profil */}
            <MobileBottomNav
              currentTab={passengerTab}
              onChangeTab={(tab) => setPassengerTab(tab as any)}
              onOpenDrawer={() => setIsDrawerOpen(true)}
              hasActiveRide={hasActiveRide}
            />
          </>
        )}

        {/* DRIVER PRO EXPERIENCE */}
        {currentMode === 'driver' && (
          <DriverMobileView
            onExitToPassenger={async () => {
              await switchDemoRole('passenger');
              setCurrentMode('passenger');
            }}
          />
        )}

        {/* ADMIN MANAGEMENT CONSOLE */}
        {currentMode === 'admin' && (
          <AdminMobileView
            onExitToPassenger={async () => {
              await switchDemoRole('passenger');
              setCurrentMode('passenger');
            }}
          />
        )}
      </div>

      {/* 3. Slide-in Profile & App Settings Drawer */}
      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        currentMode={currentMode}
        onSwitchMode={(mode) => {
          setCurrentMode(mode);
        }}
        onOpenHistory={() => {
          setCurrentMode('passenger');
          setPassengerTab('history');
        }}
      />
    </MobileFrame>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <LanguageProvider>
        <SocketProvider>
          <AppContent />
        </SocketProvider>
      </LanguageProvider>
    </AuthProvider>
  );
};

export default App;
