import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { Ride, DriverProfile } from '../../shared/types';
import {
  Car, Power, MapPin, Phone, Banknote, ShieldAlert,
  CheckCircle, Navigation, Clock, AlertTriangle, ArrowRight,
  Wallet, Volume2, CheckCircle2
} from 'lucide-react';

export const DriverView: React.FC = () => {
  const { user, token, refreshUser } = useAuth();
  const { t } = useLanguage();
  const { lastMessage, subscribeRide } = useSocket();

  const [activeTab, setActiveTab] = useState<'orders' | 'earnings'>('orders');

  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [availableRides, setAvailableRides] = useState<Ride[]>([]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [earningsSummary, setEarningsSummary] = useState<any>(null);

  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);
  const [showCashCollectModal, setShowCashCollectModal] = useState<boolean>(false);

  // Play modern synthesized audio chime via Web Audio API
  const playNotificationChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.6);
    } catch (e) {
      // AudioContext blocked or unavailable
    }
  };

  // 1. Fetch Driver Profile & Active Ride
  const fetchDriverData = async () => {
    if (!token) return;
    try {
      const [profRes, rideRes] = await Promise.all([
        fetch('/api/drivers/me', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/rides/active', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      const profData = await profRes.json();
      if (profData.success && profData.driver) {
        setDriverProfile(profData.driver);
        setIsOnline(profData.driver.isOnline);
      }

      const rideData = await rideRes.json();
      if (rideData.success && rideData.hasActiveRide) {
        setActiveRide(rideData.ride);
        subscribeRide(rideData.ride.id);
      } else {
        setActiveRide(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 2. Fetch Available Rides
  const fetchAvailableRides = async () => {
    if (!token || !isOnline) return;
    try {
      const res = await fetch('/api/rides/available', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAvailableRides(data.rides || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 3. Fetch Earnings Summary
  const fetchEarnings = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/finance/driver-summary', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setEarningsSummary(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDriverData();
  }, [token]);

  useEffect(() => {
    if (isOnline) {
      fetchAvailableRides();
      const interval = setInterval(fetchAvailableRides, 4000);
      return () => clearInterval(interval);
    } else {
      setAvailableRides([]);
    }
  }, [isOnline]);

  useEffect(() => {
    if (activeTab === 'earnings') {
      fetchEarnings();
    }
  }, [activeTab]);

  // 4. WebSocket Updates
  useEffect(() => {
    if (!lastMessage) return;

    if (lastMessage.type === 'new_ride_offer' && isOnline && !activeRide) {
      playNotificationChime();
      setAvailableRides(prev => [lastMessage.ride, ...prev.filter(r => r.id !== lastMessage.ride.id)]);
    }

    if (lastMessage.type === 'ride_status_change' && activeRide && activeRide.id === lastMessage.rideId) {
      setActiveRide(lastMessage.ride);
      if (['completed', 'cancelled_by_passenger', 'cancelled_by_driver'].includes(lastMessage.status)) {
        setActiveRide(null);
        fetchEarnings();
        fetchDriverData();
      }
    }
  }, [lastMessage, isOnline]);

  // 5. Toggle Online / Offline
  const handleToggleOnline = async () => {
    if (!token) return;
    const targetStatus = !isOnline;
    setIsActionLoading(true);

    try {
      const res = await fetch('/api/drivers/status', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isOnline: targetStatus })
      });
      const data = await res.json();

      if (data.success) {
        setIsOnline(targetStatus);
      } else {
        alert(data.message || 'Holatni oʻzgartirib boʻlmadi');
      }
    } catch (err) {
      alert('Server bilan aloqa uzildi');
    } finally {
      setIsActionLoading(false);
    }
  };

  // 6. Accept Ride
  const handleAcceptRide = async (rideId: string) => {
    if (!token) return;
    setIsActionLoading(true);

    try {
      const res = await fetch(`/api/rides/${rideId}/accept`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.success && data.ride) {
        setActiveRide(data.ride);
        subscribeRide(data.ride.id);
        setAvailableRides(prev => prev.filter(r => r.id !== rideId));
      } else {
        alert(data.message || 'Buyurtmani qabul qilish imkoni boʻlmadi (boshqa haydovchi qabul qilgan boʻlishi mumkin)');
        fetchAvailableRides();
      }
    } catch (err) {
      alert('Server bilan aloqa uzildi');
    } finally {
      setIsActionLoading(false);
    }
  };

  // 7. Status updates: arrive, start, complete
  const handleArrive = async () => {
    if (!activeRide || !token) return;
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/rides/${activeRide.id}/arrive`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setActiveRide(data.ride);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleStart = async () => {
    if (!activeRide || !token) return;
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/rides/${activeRide.id}/start`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setActiveRide(data.ride);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleConfirmCompleteCash = async () => {
    if (!activeRide || !token) return;
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/rides/${activeRide.id}/complete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setShowCashCollectModal(false);
        setActiveRide(null);
        fetchEarnings();
        fetchDriverData();
      } else {
        alert(data.message || 'Xatolik yuz berdi');
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const isApproved = driverProfile?.verificationStatus === 'approved';

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 sm:py-6 space-y-4">
      {/* Verification Warning for Non-Approved Drivers */}
      {!isApproved && driverProfile && (
        <div className="bg-amber-50 border border-amber-300 p-4 rounded-3xl shadow-sm text-xs space-y-2">
          <div className="flex items-center gap-2 font-black text-amber-900 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            Haydovchi arizasi holati: {driverProfile.verificationStatus.toUpperCase()}
          </div>
          <p className="text-amber-800 leading-relaxed font-medium">
            {driverProfile.verificationStatus === 'submitted' && t('driver.verificationPending')}
            {driverProfile.verificationStatus === 'rejected' && `${t('driver.verificationRejected')} ${driverProfile.rejectionReason || 'Hujjatlar mos kelmadi'}`}
            {driverProfile.verificationStatus === 'suspended' && t('driver.verificationSuspended')}
          </p>
          <div className="text-[11px] text-amber-700 bg-amber-100/70 p-2 rounded-xl">
            Tizim xavfsizligi talablariga koʻra, faqatgina maʼmuriyat tomonidan toʻliq tasdiqlangan haydovchilar onlayn rejimga oʻtishi va buyurtmalarni qabul qilishi mumkin.
          </div>
        </div>
      )}

      {/* Driver Header & Online Switcher */}
      <div className="bg-white rounded-3xl p-5 shadow-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-2xl shadow-sm">
            🚖
          </div>
          <div>
            <div className="text-base font-black text-slate-900 flex items-center gap-2">
              {driverProfile?.fullName || user?.fullName}
              <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${
                isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {driverProfile?.verificationStatus}
              </span>
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {driverProfile?.vehicle?.make} {driverProfile?.vehicle?.model} • <b className="text-slate-800">{driverProfile?.vehicle?.plateNumber}</b>
            </div>
          </div>
        </div>

        {/* Online / Offline Button */}
        <button
          onClick={handleToggleOnline}
          disabled={!isApproved || isActionLoading}
          className={`px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md ${
            isOnline
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          } disabled:opacity-50 active:scale-95`}
        >
          <Power className="w-4 h-4" />
          {isOnline ? t('driver.online') : t('driver.offline')}
        </button>
      </div>

      {/* Sub Tabs: Orders / Earnings */}
      <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit border border-slate-200 text-xs font-bold">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'orders' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('driver.incomingRequests')} ({availableRides.length})
        </button>
        <button
          onClick={() => setActiveTab('earnings')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'earnings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          {t('nav.earnings')}
        </button>
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {/* Active Trip Workflow Panel (If in an active ride) */}
          {activeRide && (
            <div className="bg-white rounded-3xl p-5 shadow-2xl border-2 border-amber-400 space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping inline-block" />
                  Biriktirilgan faol safar ({activeRide.status})
                </span>
                <div className="text-right">
                  <div className="text-base font-black text-slate-900">
                    {(activeRide.finalFareUzs || activeRide.estimatedFareUzs).toLocaleString()} soʻm (Naqd)
                  </div>
                  <div className="text-[11px] font-bold text-emerald-700">
                    Sizning sof ulushingiz: ~{Math.round((activeRide.finalFareUzs || activeRide.estimatedFareUzs) * 0.9).toLocaleString()} soʻm
                  </div>
                </div>
              </div>

              {/* Passenger Contact */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Yoʻlovchi:</div>
                  <div className="text-sm font-black text-slate-900">{activeRide.passengerName}</div>
                  <div className="text-xs text-slate-600 font-semibold">{activeRide.passengerPhone}</div>
                </div>
                <a
                  href={`tel:${activeRide.passengerPhone}`}
                  className="p-3 bg-emerald-500 text-white rounded-xl shadow-md hover:bg-emerald-600 transition-colors flex items-center gap-1.5 text-xs font-bold"
                >
                  <Phone className="w-4 h-4" />
                  <span>Qoʻngʻiroq</span>
                </a>
              </div>

              {/* Addresses */}
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-black flex items-center justify-center text-[10px] shrink-0 mt-0.5">A</span>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Chiqish manzili:</span>
                    <span className="font-bold text-slate-900 text-xs">{activeRide.pickup.address}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-700 font-black flex items-center justify-center text-[10px] shrink-0 mt-0.5">B</span>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Borish manzili:</span>
                    <span className="font-bold text-slate-900 text-xs">{activeRide.destination.address}</span>
                  </div>
                </div>
              </div>

              {/* Driver Lifecycle Action Buttons */}
              <div className="pt-2">
                {['driver_assigned', 'driver_en_route'].includes(activeRide.status) && (
                  <button
                    onClick={handleArrive}
                    disabled={isActionLoading}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Chiqish joyiga yetib keldim (A nuqtada)</span>
                  </button>
                )}

                {activeRide.status === 'driver_arrived' && (
                  <button
                    onClick={handleStart}
                    disabled={isActionLoading}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Yoʻlovchi oʻtirdi · Safarni boshlash</span>
                  </button>
                )}

                {activeRide.status === 'in_progress' && (
                  <button
                    onClick={() => setShowCashCollectModal(true)}
                    disabled={isActionLoading}
                    className="w-full py-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 active:scale-98 animate-pulse"
                  >
                    <Banknote className="w-5 h-5" />
                    <span>Safarni yakunlash · Naqd pulni qabul qilish</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Incoming Available Offers List */}
          {!activeRide && (
            <div className="space-y-3">
              {availableRides.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center shadow-lg border border-slate-200 space-y-2">
                  <div className="text-4xl">📡</div>
                  <div className="text-sm font-black text-slate-800">
                    {isOnline ? 'Hozircha yangi buyurtmalar yoʻq' : 'Siz oflayn rejimdasiz'}
                  </div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    {isOnline
                      ? 'Yangi yoʻlovchilar taksi chaqirishi bilan ushbu ekranda ovozli signal bilan koʻrsatiladi.'
                      : 'Yangi buyurtmalarni qabul qilish uchun yuqoridagi "Onlayn" tugmasini bosing.'}
                  </p>
                </div>
              ) : (
                availableRides.map(offer => (
                  <div
                    key={offer.id}
                    className="bg-white rounded-3xl p-5 shadow-xl border-2 border-emerald-400 space-y-4 animate-in slide-in-from-top-3 duration-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 animate-bounce" />
                        Yangi buyurtma!
                      </span>
                      <div className="text-right">
                        <div className="text-xl font-black text-slate-900">
                          {offer.estimatedFareUzs.toLocaleString()} soʻm
                        </div>
                        <div className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md inline-block">
                          💵 Naqd toʻlov
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">A</span>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold block uppercase">Chiqish:</span>
                          <span className="font-bold text-slate-800">{offer.pickup.address}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">B</span>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold block uppercase">Borish:</span>
                          <span className="font-bold text-slate-800">{offer.destination.address}</span>
                        </div>
                      </div>
                      <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>Yoʻl: <b>{offer.distanceKm} km</b></span>
                        <span className="text-emerald-700 font-bold">Sof daromad: ~{Math.round(offer.estimatedFareUzs * 0.9).toLocaleString()} soʻm</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleAcceptRide(offer.id)}
                      disabled={isActionLoading}
                      className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98"
                    >
                      <CheckCircle className="w-5 h-5" />
                      <span>Buyurtmani qabul qilish</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Earnings Tab */}
      {activeTab === 'earnings' && earningsSummary && (
        <div className="bg-white rounded-3xl p-5 shadow-lg border border-slate-200 space-y-5">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-amber-500" />
              Mening daromadlarim va hisob-kitob
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Naqd toʻlovlar asosida hisoblangan daromad va platforma komissiyasi
            </p>
          </div>

          {/* Key metrics grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">Bugungi sof daromad</div>
              <div className="text-xl font-black text-emerald-950 mt-1">
                {(earningsSummary.todayDriverEarnings || 0).toLocaleString()} <span className="text-xs font-bold">soʻm</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Yigʻilgan naqd pul</div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {(earningsSummary.todayTotalCashCollected || 0).toLocaleString()} <span className="text-xs font-bold">soʻm</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Bugungi safarlar</div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {earningsSummary.todayTripsCount || 0} <span className="text-xs font-bold">ta</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
              <div className="text-[10px] font-black uppercase text-amber-800 tracking-wider">Toʻlanishi kerak komissiya</div>
              <div className="text-xl font-black text-amber-950 mt-1">
                {(earningsSummary.unpaidCommissionDebt || 0).toLocaleString()} <span className="text-xs font-bold">soʻm</span>
              </div>
            </div>
          </div>

          {/* Granular Ledger */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
              Oxirgi moliyaviy yozuvlar (Ledger)
            </h4>

            {(!earningsSummary.ledger || earningsSummary.ledger.length === 0) ? (
              <div className="text-center py-6 text-xs text-slate-400">
                Hozircha yozuvlar mavjud emas
              </div>
            ) : (
              <div className="space-y-2">
                {earningsSummary.ledger.map((item: any) => (
                  <div key={item.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-800">
                        {item.pickup_address} → {item.destination_address}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(item.created_at).toLocaleDateString('uz-UZ', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-emerald-700">
                        +{(item.driver_earnings_uzs || 0).toLocaleString()} soʻm
                      </div>
                      <div className="text-[10px] text-slate-500 font-semibold">
                        Komissiya: -{(item.platform_commission_uzs || 0).toLocaleString()} soʻm
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Driver Cash Collection Confirmation Modal */}
      {showCashCollectModal && activeRide && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="text-center space-y-1">
              <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto">
                <Banknote className="w-8 h-8 stroke-[2.5]" />
              </div>
              <h3 className="text-xl font-black text-slate-900">Naqd pul qabul qilish</h3>
              <p className="text-xs text-slate-500 font-medium">
                Yoʻlovchidan naqd pul toʻliq qabul qilindimi?
              </p>
            </div>

            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 space-y-2 text-xs">
              <div className="flex justify-between items-center text-sm font-black text-slate-900">
                <span>Yigʻilishi kerak naqd pul:</span>
                <span>{(activeRide.finalFareUzs || activeRide.estimatedFareUzs).toLocaleString()} soʻm</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 font-semibold border-t border-amber-200/80 pt-2">
                <span>Platforma komissiyasi (10%):</span>
                <span className="text-amber-800 font-bold">-{Math.round((activeRide.finalFareUzs || activeRide.estimatedFareUzs) * 0.1).toLocaleString()} soʻm</span>
              </div>
              <div className="flex justify-between items-center text-emerald-800 font-black border-t border-amber-200/80 pt-2 text-sm">
                <span>Sizning sof daromadingiz:</span>
                <span>+{Math.round((activeRide.finalFareUzs || activeRide.estimatedFareUzs) * 0.9).toLocaleString()} soʻm</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCashCollectModal(false)}
                className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl transition-all"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={handleConfirmCompleteCash}
                disabled={isActionLoading}
                className="flex-2 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Naqd pul olindi · Yakunlash</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
