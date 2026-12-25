import React from 'react';
import { Ride } from '../shared/types';
import { Banknote, CheckCircle2, Car, MapPin, Clock, ArrowRight } from 'lucide-react';

interface CashReceiptModalProps {
  ride: Ride;
  onConfirmPayment: () => void;
}

export const CashReceiptModal: React.FC<CashReceiptModalProps> = ({
  ride,
  onConfirmPayment
}) => {
  const fare = ride.finalFareUzs || ride.estimatedFareUzs;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="text-center space-y-1.5">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
          </div>
          <h3 className="text-xl font-black text-slate-900">Safar yakunlandi!</h3>
          <p className="text-xs text-slate-500 font-medium">
            Iltimos, koʻrsatilgan summani haydovchiga toʻgʻridan-toʻgʻri naqd pulda toʻlang
          </p>
        </div>

        {/* Amount to Pay Cash Box */}
        <div className="bg-amber-500/10 border-2 border-amber-500/30 rounded-2xl p-5 text-center space-y-1">
          <div className="text-xs font-bold text-amber-900 uppercase tracking-wider">
            Haydovchiga toʻlanadigan summa:
          </div>
          <div className="text-4xl font-black text-slate-950 tracking-tight">
            {fare.toLocaleString()} <span className="text-lg font-bold text-slate-700">soʻm</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-950 bg-amber-200/80 px-3 py-1 rounded-full mt-2">
            <Banknote className="w-4 h-4" />
            <span>Faqat naqd pul orqali toʻlov</span>
          </div>
        </div>

        {/* Trip details */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-slate-700">
              <span className="font-bold text-slate-900">Chiqish:</span> {ride.pickup.address}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-slate-700">
              <span className="font-bold text-slate-900">Borish:</span> {ride.destination.address}
            </div>
          </div>
          <div className="border-t border-slate-200/80 pt-2 flex items-center justify-between text-slate-600 font-medium">
            <span className="flex items-center gap-1">
              <Car className="w-3.5 h-3.5" />
              {ride.driverName || 'Rustam Haydarov'} ({ride.vehicleInfo?.model || 'Cobalt'}, {ride.vehicleInfo?.plateNumber || '60 A 777 BA'})
            </span>
            <span className="flex items-center gap-1 font-bold text-slate-900">
              <Clock className="w-3.5 h-3.5" />
              {ride.distanceKm} km
            </span>
          </div>
        </div>

        {/* Confirm Payment CTA */}
        <button
          onClick={onConfirmPayment}
          className="w-full py-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98"
        >
          <span>Naqd pul topshirildi · Baholash</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
