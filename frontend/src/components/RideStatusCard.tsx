import React from 'react';
import { Ride } from '../shared/types';
import { useLanguage } from '../contexts/LanguageContext';
import { Car, Phone, MapPin, Clock, Banknote, XCircle, AlertCircle, CheckCircle } from 'lucide-react';

interface RideStatusCardProps {
  ride: Ride;
  onCancel: () => void;
  isCancelling?: boolean;
}

export const RideStatusCard: React.FC<RideStatusCardProps> = ({
  ride,
  onCancel,
  isCancelling = false
}) => {
  const { t } = useLanguage();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'searching_for_driver':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'driver_assigned':
      case 'driver_en_route':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'driver_arrived':
        return 'bg-purple-100 text-purple-900 border-purple-300 animate-pulse';
      case 'in_progress':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'completed':
        return 'bg-green-100 text-green-900 border-green-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const isTerminal = ['completed', 'cancelled_by_passenger', 'cancelled_by_driver'].includes(ride.status);

  return (
    <div className="bg-white rounded-2xl p-5 shadow-lg border border-slate-200 space-y-4">
      {/* Header Status Badge */}
      <div className="flex items-center justify-between">
        <div className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full border ${getStatusColor(ride.status)} flex items-center gap-1.5`}>
          {ride.status === 'searching_for_driver' && <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping inline-block" />}
          {ride.status === 'driver_arrived' && <CheckCircle className="w-3.5 h-3.5" />}
          {t(`rideStatus.${ride.status}`)}
        </div>
        <div className="text-right">
          <div className="text-sm font-black text-slate-900">
            {(ride.finalFareUzs || ride.estimatedFareUzs).toLocaleString()} soʻm
          </div>
          <div className="text-[11px] font-bold text-amber-700 flex items-center justify-end gap-1">
            <Banknote className="w-3 h-3" />
            Naqd pul
          </div>
        </div>
      </div>

      {/* Driver & Vehicle Info (If Assigned) */}
      {ride.driverName ? (
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xl shadow-xs">
              🚖
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{ride.driverName}</div>
              <div className="text-xs text-slate-600 font-medium">
                {ride.vehicleInfo ? `${ride.vehicleInfo.color} ${ride.vehicleInfo.make} ${ride.vehicleInfo.model}` : 'Chevrolet Cobalt'}
              </div>
              <div className="text-[11px] font-black tracking-wider text-slate-800 bg-white px-1.5 py-0.5 rounded border border-slate-200 inline-block mt-0.5">
                {ride.vehicleInfo?.plateNumber || '60 A 777 BA'}
              </div>
            </div>
          </div>
          {ride.driverPhone && (
            <a
              href={`tel:${ride.driverPhone}`}
              className="p-2.5 bg-emerald-500 text-white rounded-xl shadow-sm hover:bg-emerald-600 transition-colors"
              title="Haydovchiga qoʻngʻiroq qilish"
            >
              <Phone className="w-4 h-4" />
            </a>
          )}
        </div>
      ) : (
        <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
          <span>Yaqin atrofdagi boʻsh haydovchilarga taklif yuborildi...</span>
        </div>
      )}

      {/* Route Addresses */}
      <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
        <div className="flex items-start gap-2 text-slate-700">
          <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">A</span>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold block uppercase">Chiqish manzili:</span>
            <span className="font-semibold text-slate-900">{ride.pickup.address}</span>
          </div>
        </div>
        <div className="flex items-start gap-2 text-slate-700">
          <span className="w-4 h-4 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">B</span>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold block uppercase">Borish manzili:</span>
            <span className="font-semibold text-slate-900">{ride.destination.address}</span>
          </div>
        </div>
      </div>

      {/* Distance & Info */}
      <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
        <div className="flex items-center gap-1.5 font-medium">
          <MapPin className="w-3.5 h-3.5 text-slate-400" />
          <span>Masofa: <b className="text-slate-900">{ride.distanceKm} km</b></span>
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>Vaqt: <b className="text-slate-900">~{Math.round((ride.distanceKm / 35) * 60)} daqiqa</b></span>
        </div>
      </div>

      {/* Cancel Button (If not completed) */}
      {!isTerminal && (
        <button
          onClick={onCancel}
          disabled={isCancelling}
          className="w-full py-2.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <XCircle className="w-4 h-4" />
          {isCancelling ? 'Bekor qilinmoqda...' : 'Safarni bekor qilish'}
        </button>
      )}
    </div>
  );
};
