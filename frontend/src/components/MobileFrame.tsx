import React, { useState } from 'react';
import { Smartphone, Maximize2, Minimize2 } from 'lucide-react';

interface MobileFrameProps {
  children: React.ReactNode;
}

export const MobileFrame: React.FC<MobileFrameProps> = ({ children }) => {
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center sm:p-4 selection:bg-amber-400 selection:text-slate-950 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Desktop Helper Bar */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-[430px] mb-2 px-3 text-slate-400 text-xs font-semibold">
        <div className="flex items-center gap-1.5 text-slate-300">
          <Smartphone className="w-4 h-4 text-amber-400" />
          <span>Andijon Taksi — Mobile App (Android / iOS)</span>
        </div>
        <button
          onClick={() => setIsFullScreen(!isFullScreen)}
          className="hover:text-white flex items-center gap-1 bg-slate-800/80 px-2.5 py-1 rounded-lg transition-colors border border-slate-700/60"
        >
          {isFullScreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Telefon hoshiyasi</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Toʻliq ekran</span>
            </>
          )}
        </button>
      </div>

      {/* Main Container: Mobile phone mockup on desktop, full-width on mobile */}
      <div
        className={`w-full bg-slate-950 overflow-hidden flex flex-col shadow-2xl transition-all duration-300 ${
          isFullScreen
            ? 'w-full h-screen max-w-none rounded-none border-none'
            : 'sm:max-w-[420px] sm:h-[880px] sm:max-h-[95vh] sm:rounded-[44px] sm:border-[8px] sm:border-slate-800 sm:ring-1 sm:ring-slate-700/50'
        }`}
      >
        {/* Dynamic Island / Top Speaker Notch on Desktop Mockup */}
        {!isFullScreen && (
          <div className="hidden sm:flex justify-center pt-2 pb-1 bg-slate-950 shrink-0">
            <div className="w-24 h-4 bg-slate-900 rounded-full flex items-center justify-end px-3">
              <span className="w-2 h-2 rounded-full bg-slate-800 inline-block"></span>
            </div>
          </div>
        )}

        {/* Mobile Viewport Content */}
        <div className="flex-1 flex flex-col overflow-hidden relative bg-slate-50">
          {children}
        </div>

        {/* Bottom Home Indicator Bar (iPhone/Android gesture bar) */}
        <div className="bg-white py-1 flex justify-center shrink-0">
          <div className="w-32 h-1 bg-slate-300 rounded-full"></div>
        </div>
      </div>
    </div>
  );
};
