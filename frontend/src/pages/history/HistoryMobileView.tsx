import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Ride } from '../../shared/types';
import { History, MapPin, Car, ArrowRight, RotateCcw, LifeBuoy } from 'lucide-react';
import { SupportTicketModal } from '../../components/SupportTicketModal';

interface HistoryMobileViewProps {
  onReorder: (pickup: any, destination: any) => void;
}

export const HistoryMobileView: React.FC<HistoryMobileViewProps> = ({ onReorder }) => {
  const { token } = useAuth();
  const { t } = useLanguage();
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showSupportModal, setShowSupportModal] = useState<boolean>(false);
  const [selectedRideId, setSelectedRideId] = useState<string | undefined>(undefined);

  const fetchHistory = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/rides/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setHistory(data.history || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [token]);

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto bg-slate-50 p-4 space-y-4 pb-20 select-none">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-amber-500" />
            Safarlar tarixi
          </h2>
          <p className="text-xs text-slate-500 font-medium">Barcha amalga oshirilgan safarlaringiz</p>
        </div>
        <button
          onClick={() => { setSelectedRideId(undefined); setShowSupportModal(true); }}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
        >
          <LifeBuoy className="w-3.5 h-3.5" />
          <span>Yordam</span>
        </button>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-20 text-xs font-bold text-slate-400">
          Yuklanmoqda...
        </div>
      ) : history.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm space-y-2">
          <div className="text-4xl">📜</div>
          <div className="text-sm font-black text-slate-800">Hozircha safarlar yoʻq</div>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Birinchi taksini buyurtma qilganingizdan soʻng barcha safar cheklari shu yerda saqlanadi.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((ride) => (
            <div
              key={ride.id}
              className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-500">
                  {new Date(ride.requested_at).toLocaleDateString('uz-UZ', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
                <span className="font-black text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                  {(Number((ride as any).final_fare_uzs || (ride as any).finalFareUzs || (ride as any).estimated_fare_uzs || (ride as any).estimatedFareUzs || 0)).toLocaleString()} soʻm (Naqd)
                </span>
              </div>

              <div className="space-y-1 text-xs">
                <div className="flex items-start gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 text-white font-black text-[9px] flex items-center justify-center shrink-0 mt-0.5">A</span>
                  <span className="font-bold text-slate-800 truncate">{(ride as any).pickup_address || (ride as any).pickupAddress || (ride as any).pickup?.address || 'Chiqish'}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-rose-500 text-white font-black text-[9px] flex items-center justify-center shrink-0 mt-0.5">B</span>
                  <span className="font-bold text-slate-800 truncate">{(ride as any).destination_address || (ride as any).dest_address || (ride as any).destAddress || (ride as any).destination?.address || 'Borish'}</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <Car className="w-3.5 h-3.5" />
                  <span>{(ride as any).vehicle_model || (ride as any).vehicleModel || 'Cobalt'} ({(ride as any).plate_number || (ride as any).vehiclePlateNumber || (ride as any).vehicle_plate_number || '60 A 777 BA'})</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setSelectedRideId(ride.id); setShowSupportModal(true); }}
                    className="text-[11px] text-slate-400 hover:text-slate-600 font-bold"
                  >
                    Shikoyat
                  </button>
                  <button
                    onClick={() => onReorder(
                      { lat: ride.pickup_lat, lng: ride.pickup_lng, address: ride.pickup_address },
                      { lat: ride.dest_lat, lng: ride.dest_lng, address: ride.destination_address }
                    )}
                    className="px-2.5 py-1 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-[11px] rounded-xl flex items-center gap-1 transition-all active:scale-95"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Qayta chaqirish</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showSupportModal && (
        <SupportTicketModal
          rideId={selectedRideId}
          onClose={() => setShowSupportModal(false)}
          onSubmitted={() => setShowSupportModal(false)}
        />
      )}
    </div>
  );
};
