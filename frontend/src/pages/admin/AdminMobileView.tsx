import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  ShieldCheck, Users, Car, Navigation, Banknote,
  AlertTriangle, Check, RefreshCw, FileText, Settings, Layers, ArrowLeft
} from 'lucide-react';

interface AdminMobileViewProps {
  onExitToPassenger?: () => void;
}

export const AdminMobileView: React.FC<AdminMobileViewProps> = ({ onExitToPassenger }) => {
  const { token } = useAuth();
  const { t } = useLanguage();

  const [subTab, setSubTab] = useState<'metrics' | 'areas' | 'drivers' | 'ledger' | 'pricing'>('metrics');
  const [metrics, setMetrics] = useState<any>(null);
  const [areas, setAreas] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [pricing, setPricing] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchMetrics = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/metrics', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setMetrics(data.metrics);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAreas = async () => {
    try {
      const res = await fetch('/api/geo/service-areas');
      const data = await res.json();
      if (data.success) setAreas(data.serviceAreas || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDrivers = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/drivers', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setDrivers(data.drivers || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLedger = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/finance/ledger', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setLedger(data.ledger || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPricing = async () => {
    try {
      const res = await fetch('/api/pricing');
      const data = await res.json();
      if (data.success) setPricing(data.pricing);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMetrics();
    fetchAreas();
    fetchDrivers();
    fetchLedger();
    fetchPricing();
  }, [token]);

  const handleActivateArea = async (areaId: string) => {
    if (!token) return;
    if (!confirm('Izboskan Toʻrtkoʻli ekanligini tasdiqlab, faollashtirasizmi?')) return;
    try {
      const res = await fetch(`/api/geo/service-areas/${areaId}/activate`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchAreas();
        fetchMetrics();
      }
    } catch (err) {
      alert('Xatolik yuz berdi');
    }
  };

  const handleApproveDriver = async (driverId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/drivers/${driverId}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'approved' })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchDrivers();
        fetchMetrics();
      }
    } catch (err) {
      alert('Xatolik');
    }
  };

  const handleMarkCollected = async (ledgerId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/finance/reconcile/${ledgerId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'collected', reason: 'Mobil admin orqali qabul qilindi' })
      });
      const data = await res.json();
      if (data.success) {
        alert('Komissiya undirildi deb qayd etildi.');
        fetchLedger();
        fetchMetrics();
      }
    } catch (err) {
      alert('Xatolik');
    }
  };

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto bg-slate-50 p-4 space-y-4 pb-20 select-none">
      {/* Top Admin Header with Exit Button */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <span>Boshqaruv Konsoli</span>
          </h2>
          <p className="text-[11px] text-slate-500 font-medium">Andijon pilot boshqaruv paneli</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => { fetchMetrics(); fetchAreas(); fetchDrivers(); fetchLedger(); }}
            className="p-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 shadow-2xs active:scale-95"
            title="Yangilash"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {onExitToPassenger && (
            <button
              onClick={onExitToPassenger}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ilova</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Clean Tabs (Zero horizontal scrollbar) */}
      <div className="grid grid-cols-4 gap-1 bg-slate-200/80 p-1 rounded-2xl text-[11px] font-bold">
        {[
          { id: 'metrics', label: 'Umumiy' },
          { id: 'areas', label: `Hudud (${areas.length})` },
          { id: 'drivers', label: `Haydovchi` },
          { id: 'ledger', label: 'Moliya' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id as any)}
            className={`py-2 px-1 rounded-xl text-center truncate transition-all ${
              subTab === tab.id
                ? 'bg-white text-slate-950 font-black shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. Metrics Tab */}
      {subTab === 'metrics' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[10px] font-black uppercase text-slate-400">Yoʻlovchilar</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {metrics?.totalPassengers ?? 1}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[10px] font-black uppercase text-slate-400">Haydovchilar</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {metrics?.approvedDrivers ?? 1} <span className="text-xs text-slate-400 font-bold">faol</span>
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[10px] font-black uppercase text-slate-400">Bajarilgan safarlar</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {metrics?.completedRides ?? 0}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[10px] font-black uppercase text-amber-700">Komissiya qarzi</div>
              <div className="text-2xl font-black text-amber-900 mt-1">
                {(metrics?.unpaidCommissionDebt ?? 0).toLocaleString()} <span className="text-xs font-bold">soʻm</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Service Areas Tab */}
      {subTab === 'areas' && (
        <div className="space-y-3">
          {areas.map((area) => {
            const isVerified = area.verificationStatus === 'verified' && area.operationalStatus === 'active';
            const isTortkol = area.id === 'area_tortkol';

            return (
              <div
                key={area.id}
                className={`p-4 rounded-3xl border bg-white space-y-2 shadow-xs ${
                  isVerified ? 'border-slate-200' : 'border-amber-300 bg-amber-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-black text-sm text-slate-900">{area.nameUz}</div>
                  <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${
                    isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200 text-amber-900'
                  }`}>
                    {area.verificationStatus}
                  </span>
                </div>

                <div className="text-xs text-slate-500 font-medium">
                  {area.district} • Radius: {(area.radiusMeters / 1000).toFixed(1)} km
                </div>

                {area.ambiguityNotes && (
                  <p className="text-[11px] text-amber-800 bg-amber-100/60 p-2 rounded-xl">
                    {area.ambiguityNotes}
                  </p>
                )}

                {isTortkol && area.verificationStatus === 'pending_verification' && (
                  <button
                    onClick={() => handleActivateArea(area.id)}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-sm transition-all"
                  >
                    Izboskan Toʻrtkoʻli sifatida tasdiqlash va faollashtirish
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Drivers Tab */}
      {subTab === 'drivers' && (
        <div className="space-y-3">
          {drivers.map((drv) => (
            <div key={drv.id} className="bg-white p-4 rounded-3xl border border-slate-200 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm text-slate-900">{drv.fullName}</span>
                <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${
                  drv.verificationStatus === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {drv.verificationStatus}
                </span>
              </div>
              <div className="text-xs text-slate-500">
                {drv.phone} • {drv.vehicle?.make} {drv.vehicle?.model} ({drv.vehicle?.plateNumber})
              </div>
              {drv.verificationStatus !== 'approved' && (
                <button
                  onClick={() => handleApproveDriver(drv.id)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl"
                >
                  Haydovchini tasdiqlash
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 4. Financial Ledger Tab */}
      {subTab === 'ledger' && (
        <div className="space-y-3">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Yigʻilgan naqd pullar va komissiyalar
          </div>
          {ledger.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400 bg-white rounded-3xl border border-slate-200">
              Hozircha moliyaviy yozuvlar mavjud emas
            </div>
          ) : (
            ledger.map((item) => (
              <div key={item.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>{item.driver_name}</span>
                  <span className="text-amber-800 font-black">{item.total_fare_uzs.toLocaleString()} soʻm (Naqd)</span>
                </div>
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Komissiya: {item.platform_commission_uzs.toLocaleString()} soʻm</span>
                  <span className={`font-black uppercase text-[10px] ${
                    item.status === 'collected' ? 'text-emerald-600' : 'text-amber-600'
                  }`}>
                    {item.status}
                  </span>
                </div>
                {item.status !== 'collected' && (
                  <button
                    onClick={() => handleMarkCollected(item.id)}
                    className="w-full py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-[11px] rounded-xl"
                  >
                    Undirildi deb belgilash
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
