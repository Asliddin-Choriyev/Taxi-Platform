import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { ServiceArea, PricingConfig } from '../../shared/types';
import { 
  ShieldCheck, MapPin, Users, Car, Banknote, LifeBuoy, FileText, 
  Settings, CheckCircle, XCircle, AlertTriangle, RefreshCw, Edit3, ArrowUpRight 
} from 'lucide-react';

export const AdminView: React.FC = () => {
  const { token } = useAuth();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'areas' | 'drivers' | 'pricing' | 'finance' | 'rides' | 'support' | 'audit'
  >('dashboard');

  // Metrics
  const [metrics, setMetrics] = useState<any>(null);

  // Geographic Areas
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [editingArea, setEditingArea] = useState<ServiceArea | null>(null);

  // Drivers
  const [drivers, setDrivers] = useState<any[]>([]);
  const [driverStatusFilter, setDriverStatusFilter] = useState<string>('all');

  // Pricing Config
  const [pricing, setPricing] = useState<PricingConfig | null>(null);
  const [pricingForm, setPricingForm] = useState<any>({});

  // Finance Ledger
  const [financeLedger, setFinanceLedger] = useState<any[]>([]);
  const [financeTotals, setFinanceTotals] = useState<any>(null);

  // Rides Oversight
  const [rides, setRides] = useState<any[]>([]);
  const [rideStatusFilter, setRideStatusFilter] = useState<string>('all');

  // Support Tickets
  const [supportTickets, setSupportTickets] = useState<any[]>([]);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(false);

  // 1. Fetch Metrics
  const fetchMetrics = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/metrics', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setMetrics(data.metrics);
    } catch (err) {
      console.error(err);
    }
  };

  // 2. Fetch Service Areas
  const fetchAreas = async () => {
    try {
      const res = await fetch('/api/geo/service-areas');
      const data = await res.json();
      if (data.success) setServiceAreas(data.serviceAreas);
    } catch (err) {
      console.error(err);
    }
  };

  // 3. Fetch Drivers
  const fetchDrivers = async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/drivers?status=${driverStatusFilter}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setDrivers(data.drivers || []);
    } catch (err) {
      console.error(err);
    }
  };

  // 4. Fetch Pricing
  const fetchPricing = async () => {
    try {
      const res = await fetch('/api/pricing');
      const data = await res.json();
      if (data.success && data.pricing) {
        setPricing(data.pricing);
        setPricingForm(data.pricing);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 5. Fetch Finance Ledger
  const fetchFinance = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/finance/ledger', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setFinanceLedger(data.ledger || []);
        setFinanceTotals(data.totals);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 6. Fetch Rides
  const fetchRides = async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/rides?status=${rideStatusFilter}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setRides(data.rides || []);
    } catch (err) {
      console.error(err);
    }
  };

  // 7. Fetch Support Tickets
  const fetchSupport = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/support/tickets', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setSupportTickets(data.tickets || []);
    } catch (err) {
      console.error(err);
    }
  };

  // 8. Fetch Audit Logs
  const fetchAuditLogs = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/audit-logs', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setAuditLogs(data.auditLogs || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMetrics();
    fetchAreas();
    fetchPricing();
  }, [token]);

  useEffect(() => {
    if (activeTab === 'drivers') fetchDrivers();
    if (activeTab === 'finance') fetchFinance();
    if (activeTab === 'rides') fetchRides();
    if (activeTab === 'support') fetchSupport();
    if (activeTab === 'audit') fetchAuditLogs();
    if (activeTab === 'areas') fetchAreas();
    if (activeTab === 'dashboard') fetchMetrics();
  }, [activeTab, driverStatusFilter, rideStatusFilter]);

  // Area Actions (Verify & Activate To'rtko'l)
  const handleUpdateAreaStatus = async (areaId: string, verificationStatus: string, operationalStatus: string) => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/geo/service-areas/${areaId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ verificationStatus, operationalStatus })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchAreas();
        fetchMetrics();
      } else {
        alert(data.message || 'Xatolik yuz berdi');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Driver Verification Actions (Approve, Reject, Suspend)
  const handleDriverAction = async (driverId: string, status: string) => {
    if (!token) return;
    let rejectionReason: string | undefined = undefined;
    if (status === 'rejected') {
      const reason = prompt('Rad etish sababini kiriting (majburiy):', 'Hujjatlar sifatsiz yoki muddati oʻtgan');
      if (!reason) return;
      rejectionReason = reason;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`/api/drivers/${driverId}/verification`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, rejectionReason })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchDrivers();
        fetchMetrics();
      } else {
        alert(data.message || 'Xatolik yuz berdi');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Pricing Update Action
  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !pricing) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/pricing/${pricing.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          baseFareUzs: Number(pricingForm.baseFareUzs),
          pricePerKmUzs: Number(pricingForm.pricePerKmUzs),
          minimumFareUzs: Number(pricingForm.minimumFareUzs),
          commissionPercent: Number(pricingForm.commissionPercent)
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('Tarif sozlamalari muvaffaqiyatli saqlandi!');
        fetchPricing();
      } else {
        alert(data.message || 'Tarifni saqlab boʻlmadi');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Financial Ledger Reconcile Action
  const handleReconcile = async (ledgerId: string) => {
    if (!token) return;
    if (!confirm('Ushbu komissiya mablagʻi amalda qabul qilindimi (Reconcile)?')) return;

    setIsLoading(true);
    try {
      const res = await fetch(`/api/finance/reconcile/${ledgerId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'collected' })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchFinance();
        fetchMetrics();
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Support Ticket Resolution Action
  const handleRespondTicket = async (ticketId: string) => {
    if (!token) return;
    const response = prompt('Foydalanuvchiga yuboriladigan rasmiy javob matnini kiriting:');
    if (!response) return;

    setIsLoading(true);
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'resolved',
          adminResponse: response
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('Murojaat muvaffaqiyatli hal qilindi!');
        fetchSupport();
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-3xl p-5 shadow-lg border border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600" />
            Maʼmuriyat Boshqaruv Markazi
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Andijon sinov loyihasi (Poytugʻ, Toʻrtkoʻl, Logʻumbek, Paxtaobod, Madaniyat)
          </p>
        </div>
        <button
          onClick={() => { fetchMetrics(); fetchAreas(); }}
          className="self-start sm:self-auto px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Yangilash
        </button>
      </div>

      {/* Admin Module Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 text-xs font-bold">
        {[
          { id: 'dashboard', label: 'Umumiy Dashboard', icon: ShieldCheck },
          { id: 'areas', label: 'Xizmat Hududlari (5)', icon: MapPin },
          { id: 'drivers', label: 'Haydovchilar', icon: Car },
          { id: 'pricing', label: 'Tarif & Komissiya', icon: Settings },
          { id: 'finance', label: 'Moliya Daftari (Ledger)', icon: Banknote },
          { id: 'rides', label: 'Safarlar Nazorati', icon: ArrowUpRight },
          { id: 'support', label: 'Murojaatlar', icon: LifeBuoy },
          { id: 'audit', label: 'Audit Jurnali', icon: FileText }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. Dashboard Tab */}
      {activeTab === 'dashboard' && metrics && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Yoʻlovchilar</div>
              <div className="text-2xl font-black text-slate-900">{metrics.passengers.registered} nafar</div>
              <div className="text-xs text-slate-500">Roʻyxatdan oʻtgan jami</div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Haydovchilar</div>
              <div className="text-2xl font-black text-emerald-600">
                {metrics.drivers.approved} tasdiqlangan
              </div>
              <div className="text-xs text-amber-600 font-semibold">
                {metrics.drivers.pending} ta koʻrib chiqilmoqda
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Safarlar</div>
              <div className="text-2xl font-black text-indigo-600">{metrics.rides.completed} bajarildi</div>
              <div className="text-xs text-slate-500">{metrics.rides.active} ta faol reys</div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Hisoblangan Komissiya</div>
              <div className="text-2xl font-black text-slate-900">
                {metrics.finances.calculatedCommissionUzs.toLocaleString()} soʻm
              </div>
              <div className="text-xs text-rose-600 font-bold">
                Qarzdorlik: {metrics.finances.outstandingCommissionUzs.toLocaleString()} soʻm
              </div>
            </div>
          </div>

          {/* Quick Geographic Status */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              Andijon Sinov Hududlari Holati
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {serviceAreas.map(area => (
                <div
                  key={area.id}
                  className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                    area.operationalStatus === 'active'
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50/70 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="font-black text-sm">{area.nameUz}</div>
                  <div className="text-[11px] font-medium">{area.district}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider">
                    {area.operationalStatus === 'active' ? '🟢 FAOL QAMROV' : '🟡 KUTILMOQDA (NOFAOL)'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. Geographic Service Areas Tab */}
      {activeTab === 'areas' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900">Boshlangʻich 5 Ta Aholi Punkti Nazorati</h3>
              <p className="text-xs text-slate-500">
                Poytug, To‘rtko‘l, Logumbek, Paxtaobod, Madaniyat. Tasdiqlanmagan hudud faollashtirilmaydi.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {serviceAreas.map(area => {
              const isPending = area.verificationStatus === 'pending_verification';
              const isActive = area.operationalStatus === 'active';

              return (
                <div key={area.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black text-slate-900">{area.nameUz}</span>
                      <span className="text-xs text-slate-500">({area.nameRu} / {area.nameEn})</span>
                      <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${
                        isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {area.operationalStatus}
                      </span>
                      <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${
                        area.verificationStatus === 'verified' ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {area.verificationStatus}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600">
                      <b>Tuman:</b> {area.district} • <b>Koordinatalar:</b> {area.centerLat.toFixed(4)}, {area.centerLng.toFixed(4)} • <b>Radius:</b> {(area.radiusMeters / 1000).toFixed(1)} km
                    </div>

                    {area.ambiguityNotes && (
                      <div className="text-xs text-amber-800 bg-amber-50 p-2 rounded-xl border border-amber-200 mt-1 max-w-2xl">
                        <b>Toponimik eslatma:</b> {area.ambiguityNotes}
                      </div>
                    )}
                  </div>

                  {/* Admin Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isPending ? (
                      <button
                        onClick={() => handleUpdateAreaStatus(area.id, 'verified', 'active')}
                        disabled={isLoading}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Izboskan Toʻrtkoʻli sifatida tasdiqlash va faollashtirish
                      </button>
                    ) : isActive ? (
                      <button
                        onClick={() => handleUpdateAreaStatus(area.id, 'verified', 'temporarily_disabled')}
                        disabled={isLoading}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
                      >
                        Vaqtincha toʻxtatish
                      </button>
                    ) : (
                      <button
                        onClick={() => handleUpdateAreaStatus(area.id, 'verified', 'active')}
                        disabled={isLoading}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors"
                      >
                        Faollashtirish
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Drivers Management Tab */}
      {activeTab === 'drivers' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900">Haydovchilarni Tekshirish va Boshqarish</h3>
              <p className="text-xs text-slate-500">Ariza maʼlumotlarini koʻrib chiqish, tasdiqlash yoki toʻxtatish</p>
            </div>

            {/* Filter */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              {['all', 'submitted', 'approved', 'rejected', 'suspended'].map(st => (
                <button
                  key={st}
                  onClick={() => setDriverStatusFilter(st)}
                  className={`px-3 py-1 rounded-lg uppercase text-[10px] transition-colors ${
                    driverStatusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {drivers.map(drv => (
              <div key={drv.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-slate-900">{drv.fullName}</span>
                    <span className="text-xs text-slate-500">({drv.phone})</span>
                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${
                      drv.verificationStatus === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {drv.verificationStatus}
                    </span>
                    {drv.isOnline ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        🟢 Onlayn
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-medium">Oflayn</span>
                    )}
                  </div>

                  <div className="text-xs text-slate-600">
                    <b>Avtomobil:</b> {drv.vehicle.color} {drv.vehicle.make} {drv.vehicle.model} • <b>Davlat raqami:</b> <span className="font-bold text-slate-900">{drv.vehicle.plateNumber}</span> • <b>Guvohnoma:</b> {drv.licenseNumber}
                  </div>

                  <div className="text-xs text-slate-500">
                    Bajarilgan safarlar: <b>{drv.totalTrips}</b> • Oʻrtacha baho: ⭐ <b>{drv.ratingAverage}</b> • Komissiya qarzi: <b className="text-rose-600">{drv.unpaidCommission.toLocaleString()} soʻm</b>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {drv.verificationStatus === 'submitted' && (
                    <>
                      <button
                        onClick={() => handleDriverAction(drv.id, 'approved')}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                      >
                        Tasdiqlash
                      </button>
                      <button
                        onClick={() => handleDriverAction(drv.id, 'rejected')}
                        className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition-colors border border-rose-200"
                      >
                        Rad etish
                      </button>
                    </>
                  )}

                  {drv.verificationStatus === 'approved' && (
                    <button
                      onClick={() => handleDriverAction(drv.id, 'suspended')}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition-colors border border-rose-200"
                    >
                      Toʻxtatish (Suspend)
                    </button>
                  )}

                  {drv.verificationStatus === 'suspended' && (
                    <button
                      onClick={() => handleDriverAction(drv.id, 'approved')}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors"
                    >
                      Qayta tiklash
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Pricing & Commission Tab */}
      {activeTab === 'pricing' && pricing && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-5 max-w-2xl">
          <div>
            <h3 className="text-base font-black text-slate-900">Tariflar va Komissiya Sozlamalari</h3>
            <p className="text-xs text-slate-500">
              Ushbu parametrlarni oʻzgartirish yangi buyurtmalar hisob-kitobiga darhol qoʻllanadi va audit jurnalida saqlanadi.
            </p>
          </div>

          <form onSubmit={handleSavePricing} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Boshlangʻich narx (soʻm)</label>
                <input
                  type="number"
                  step="500"
                  value={pricingForm.baseFareUzs || ''}
                  onChange={(e) => setPricingForm({ ...pricingForm, baseFareUzs: e.target.value })}
                  className="w-full text-xs font-bold p-3 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">1 km narxi (soʻm)</label>
                <input
                  type="number"
                  step="500"
                  value={pricingForm.pricePerKmUzs || ''}
                  onChange={(e) => setPricingForm({ ...pricingForm, pricePerKmUzs: e.target.value })}
                  className="w-full text-xs font-bold p-3 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Minimal safar narxi (soʻm)</label>
                <input
                  type="number"
                  step="500"
                  value={pricingForm.minimumFareUzs || ''}
                  onChange={(e) => setPricingForm({ ...pricingForm, minimumFareUzs: e.target.value })}
                  className="w-full text-xs font-bold p-3 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Platforma komissiyasi (%)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={pricingForm.commissionPercent || ''}
                  onChange={(e) => setPricingForm({ ...pricingForm, commissionPercent: e.target.value })}
                  className="w-full text-xs font-bold p-3 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-colors"
            >
              Tarif parametrlarini saqlash
            </button>
          </form>
        </div>
      )}

      {/* 5. Financial Ledger Tab */}
      {activeTab === 'finance' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900">Moliya Daftari (Financial Ledger)</h3>
              <p className="text-xs text-slate-500">Naqd toʻlovlar, hisoblangan va amalda yigʻilgan komissiyalar hisobi</p>
            </div>
          </div>

          {financeTotals && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">Jami Naqd Safarlar</div>
                <div className="text-base font-black text-slate-900">{financeTotals.totalCashFare.toLocaleString()} soʻm</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">Haydovchilar Ulushi</div>
                <div className="text-base font-black text-emerald-700">{financeTotals.totalDriverEarnings.toLocaleString()} soʻm</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">Hisoblangan Komissiya</div>
                <div className="text-base font-black text-indigo-700">{financeTotals.totalCalculatedCommission.toLocaleString()} soʻm</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">Undirilishi Kerak Qarz</div>
                <div className="text-base font-black text-rose-700">{financeTotals.outstandingCommission.toLocaleString()} soʻm</div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Sana</th>
                  <th className="py-2.5 px-3">Haydovchi</th>
                  <th className="py-2.5 px-3">Yoʻlovchi</th>
                  <th className="py-2.5 px-3">Naqd Summa</th>
                  <th className="py-2.5 px-3">Komissiya</th>
                  <th className="py-2.5 px-3">Holat</th>
                  <th className="py-2.5 px-3 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {financeLedger.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-500">
                      {new Date(row.created_at).toLocaleDateString('uz-UZ', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{row.driver_name}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.passenger_name}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{row.total_fare_uzs.toLocaleString()} soʻm</td>
                    <td className="py-2.5 px-3 font-bold text-indigo-600">{row.platform_commission_uzs.toLocaleString()} soʻm</td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                        row.commission_status === 'collected' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {row.commission_status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {row.commission_status === 'pending_collection' && (
                        <button
                          onClick={() => handleReconcile(row.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold"
                        >
                          Undirildi deb belgilash
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Rides Oversight Tab */}
      {activeTab === 'rides' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900">Safarlar Nazorati (Rides Oversight)</h3>
              <p className="text-xs text-slate-500">Real-vaqtdagi barcha buyurtmalar va safar hayotiy sikli</p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              {['all', 'searching_for_driver', 'driver_assigned', 'in_progress', 'completed'].map(st => (
                <button
                  key={st}
                  onClick={() => setRideStatusFilter(st)}
                  className={`px-3 py-1 rounded-lg uppercase text-[10px] transition-colors ${
                    rideStatusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {rides.map(r => (
              <div key={r.id} className="py-3 text-xs flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span>{r.pickup_address} → {r.dest_address}</span>
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                      {r.status}
                    </span>
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    Yoʻlovchi: <b>{r.passenger_name}</b> ({r.passenger_phone}) • Haydovchi: <b>{r.driver_name || 'Hali biriktirilmagan'}</b>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-black text-slate-900">{(r.final_fare_uzs || r.estimated_fare_uzs).toLocaleString()} soʻm</div>
                  <div className="text-[10px] text-slate-400">Masofa: {r.distance_km} km</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Support Tickets Tab */}
      {activeTab === 'support' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-4">
          <h3 className="text-base font-black text-slate-900">Foydalanuvchilar Murojaatlari va Shikoyatlari</h3>

          <div className="divide-y divide-slate-100">
            {supportTickets.map(tkt => (
              <div key={tkt.id} className="py-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span>{tkt.subject}</span>
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                      {tkt.category}
                    </span>
                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded ${
                      tkt.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'
                    }`}>
                      {tkt.status}
                    </span>
                  </div>
                  <span className="text-slate-400 text-[11px]">
                    {new Date(tkt.created_at).toLocaleDateString('uz-UZ')}
                  </span>
                </div>

                <p className="text-slate-700">{tkt.description}</p>
                <div className="text-[11px] text-slate-500">
                  Foydalanuvchi: <b>{tkt.user_name}</b> ({tkt.user_role}) • Tel: {tkt.user_phone}
                </div>

                {tkt.admin_response ? (
                  <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-900 border border-emerald-200">
                    <b className="block text-[10px] uppercase font-bold">Maʼmuriyat javobi:</b>
                    {tkt.admin_response}
                  </div>
                ) : (
                  <button
                    onClick={() => handleRespondTicket(tkt.id)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                  >
                    Javob berish va hal qilish
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Audit Logs Tab */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-4">
          <h3 className="text-base font-black text-slate-900">Maʼmuriy Audit Jurnali (Audit Logs)</h3>
          <p className="text-xs text-slate-500">Platformadagi barcha muhim maʼmuriy amallar qayd etilgan oʻchirilmas roʻyxat</p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2 px-3">Vaqt</th>
                  <th className="py-2 px-3">Maʼmur</th>
                  <th className="py-2 px-3">Amal</th>
                  <th className="py-2 px-3">Obyekt</th>
                  <th className="py-2 px-3">Sabab / Tafsilot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {auditLogs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-slate-500">
                      {new Date(log.timestamp).toLocaleDateString('uz-UZ', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-2 px-3 font-bold text-slate-900">{log.admin_email}</td>
                    <td className="py-2 px-3 font-mono text-[11px] text-indigo-700">{log.action}</td>
                    <td className="py-2 px-3">{log.entity_type} ({log.entity_id.substring(0, 10)}...)</td>
                    <td className="py-2 px-3 text-slate-600">{log.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
