import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { Ride, DriverProfile, LatLng } from '../../shared/types';
import { InteractiveMap } from '../../components/InteractiveMap';
import {
  Car, Power, MapPin, Phone, Banknote, ShieldAlert,
  CheckCircle, Navigation, Clock, AlertTriangle, ArrowRight, ArrowLeft,
  Wallet, Volume2, CheckCircle2, Battery, Signal, X
} from 'lucide-react';

interface DriverMobileViewProps {
  onExitToPassenger?: () => void;
}

export const DriverMobileView: React.FC<DriverMobileViewProps> = ({ onExitToPassenger }) => {
  const { user, token } = useAuth();
  const { t } = useLanguage();
  const { lastMessage, subscribeRide } = useSocket();

  const [activeTab, setActiveTab] = useState<'taximeter' | 'wallet'>('taximeter');

  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [availableRides, setAvailableRides] = useState<Ride[]>([]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [earningsSummary, setEarningsSummary] = useState<any>(null);

  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);
  const [showCashCollectModal, setShowCashCollectModal] = useState<boolean>(false);
  const [incomingOffer, setIncomingOffer] = useState<Ride | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(15);

  // Real-time Driver GPS Tracking & Location Simulation
  const [driverCurrentPos, setDriverCurrentPos] = useState<LatLng | null>(null);
  const [driverRouteWaypoints, setDriverRouteWaypoints] = useState<Array<[number, number]> | null>(null);
  const [liveDistanceKm, setLiveDistanceKm] = useState<number>(0.8);
  const [liveEtaMinutes, setLiveEtaMinutes] = useState<number>(2);
  const [driverWaitingSeconds, setDriverWaitingSeconds] = useState<number>(0);

  const triggerHaptic = () => {
    if (navigator.vibrate) navigator.vibrate([30, 50, 30]);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const playChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
      osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.6);
    } catch (e) {
      // Audio not permitted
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
      if (data.success && data.rides && data.rides.length > 0) {
        setAvailableRides(data.rides);
        if (!activeRide && !incomingOffer) {
          setIncomingOffer(data.rides[0]);
          setCountdownSeconds(15);
          playChime();
          triggerHaptic();
        }
      } else {
        setAvailableRides([]);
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
    fetchEarnings();
  }, [token]);

  useEffect(() => {
    if (isOnline) {
      fetchAvailableRides();
      const interval = setInterval(fetchAvailableRides, 3500);
      return () => clearInterval(interval);
    } else {
      setAvailableRides([]);
      setIncomingOffer(null);
    }
  }, [isOnline, activeRide]);

  // Countdown for incoming offer
  useEffect(() => {
    let timer: any = null;
    if (incomingOffer) {
      timer = setInterval(() => {
        setCountdownSeconds(prev => {
          if (prev <= 1) {
            setIncomingOffer(null);
            return 15;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [incomingOffer]);

  // 4. WebSocket Updates
  useEffect(() => {
    if (!lastMessage) return;

    if (lastMessage.type === 'new_ride_offer' && isOnline && !activeRide) {
      setIncomingOffer(lastMessage.ride);
      setCountdownSeconds(15);
      playChime();
      triggerHaptic();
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

  // 4b. Real-time Driver GPS Location Streaming & Street Waypoint Navigation Engine
  useEffect(() => {
    if (!activeRide) {
      setDriverCurrentPos(null);
      setDriverRouteWaypoints(null);
      return;
    }

    const pLat = Number(activeRide.pickup?.lat || (activeRide as any).pickup_lat || 40.8977);
    const pLng = Number(activeRide.pickup?.lng || (activeRide as any).pickup_lng || 72.2449);
    const dLat = Number(activeRide.destination?.lat || (activeRide as any).dest_lat || 40.9283);
    const dLng = Number(activeRide.destination?.lng || (activeRide as any).dest_lng || 72.4992);

    let curLat = activeRide.driverCurrentLat ? Number(activeRide.driverCurrentLat) : (pLat + 0.0062);
    let curLng = activeRide.driverCurrentLng ? Number(activeRide.driverCurrentLng) : (pLng + 0.0055);
    setDriverCurrentPos({ lat: curLat, lng: curLng });

    let localWaypoints: Array<[number, number]> = [];
    let localIdx = 0;
    let totalKm = 1.0;

    // Fetch real OSRM street route
    const fetchStreetRoute = async () => {
      try {
        const isApproaching = ['driver_assigned', 'driver_en_route'].includes(activeRide.status);
        const originPt = isApproaching ? { lat: curLat, lng: curLng } : { lat: pLat, lng: pLng };
        const destPt = isApproaching ? { lat: pLat, lng: pLng } : { lat: dLat, lng: dLng };

        const res = await fetch('/api/geo/route', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ origin: originPt, destination: destPt })
        });
        const data = await res.json();
        if (data.success && data.geometry && data.geometry.length > 0) {
          localWaypoints = data.geometry;
          setDriverRouteWaypoints(data.geometry);
          totalKm = data.distanceKm || 1.0;
          setLiveDistanceKm(data.distanceKm);
          setLiveEtaMinutes(data.durationMinutes);
        }
      } catch (err) {
        console.warn('Driver street route error:', err);
      }
    };

    fetchStreetRoute();

    const interval = setInterval(async () => {
      if (!['driver_assigned', 'driver_en_route', 'in_progress'].includes(activeRide.status)) {
        return;
      }

      if (localWaypoints.length > 0) {
        // Advance smoothly through the actual road network vertices
        localIdx = Math.min(localWaypoints.length - 1, localIdx + 1);
        const pt = localWaypoints[localIdx];
        curLat = pt[0];
        curLng = pt[1];

        const fractionLeft = (localWaypoints.length - 1 - localIdx) / Math.max(1, localWaypoints.length - 1);
        const remainingDist = parseFloat((totalKm * fractionLeft).toFixed(2));
        const remainingEta = Math.max(1, Math.round((remainingDist / 35) * 60));
        setLiveDistanceKm(remainingDist);
        setLiveEtaMinutes(remainingEta);
      } else {
        const targetLat = activeRide.status === 'in_progress' ? dLat : pLat;
        const targetLng = activeRide.status === 'in_progress' ? dLng : pLng;
        const deltaLat = targetLat - curLat;
        const deltaLng = targetLng - curLng;
        const dist = Math.sqrt(deltaLat * deltaLat + deltaLng * deltaLng);
        if (dist > 0.0003) {
          const step = Math.min(0.0008, dist * 0.25);
          curLat = parseFloat((curLat + (deltaLat / dist) * step).toFixed(6));
          curLng = parseFloat((curLng + (deltaLng / dist) * step).toFixed(6));
        } else {
          curLat = targetLat;
          curLng = targetLng;
        }
      }

      setDriverCurrentPos({ lat: curLat, lng: curLng });

      // Transmit updated coordinates to backend & WebSocket
      try {
        await fetch(`/api/rides/${activeRide.id}/location`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ lat: curLat, lng: curLng })
        });
      } catch (err) {
        // Silent error
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [activeRide?.id, activeRide?.status, token]);

  // Waiting timer when arrived
  useEffect(() => {
    let timer: any = null;
    if (activeRide?.status === 'driver_arrived') {
      timer = setInterval(() => {
        setDriverWaitingSeconds(prev => prev + 1);
      }, 1000);
    } else {
      setDriverWaitingSeconds(0);
    }
    return () => clearInterval(timer);
  }, [activeRide?.status]);

  // 5. Toggle Online / Offline
  const handleToggleOnline = async () => {
    triggerHaptic();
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
    } finally {
      setIsActionLoading(false);
    }
  };

  // 6. Accept Ride
  const handleAcceptRide = async (rideId: string) => {
    triggerHaptic();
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
        setIncomingOffer(null);
        subscribeRide(data.ride.id);
      } else {
        alert(data.message || 'Buyurtmani boshqa haydovchi qabul qildi');
        setIncomingOffer(null);
        fetchAvailableRides();
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  // Lifecycle steps
  const handleArrive = async () => {
    triggerHaptic();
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
    triggerHaptic();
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

  const handleCompleteCash = async () => {
    triggerHaptic();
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
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const isApproved = driverProfile?.verificationStatus === 'approved';

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto bg-slate-900 text-white p-4 space-y-4 select-none pb-20">
      {/* Top Driver Pro Bar */}
      <div className="flex items-center justify-between pb-1 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-black tracking-wider uppercase text-amber-400">Haydovchi Pro</span>
        </div>
        {onExitToPassenger && (
          <button
            onClick={onExitToPassenger}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Yoʻlovchi rejimi</span>
          </button>
        )}
      </div>

      {/* Driver Profile & Shift Status */}
      <div className="flex items-center justify-between bg-slate-800/80 backdrop-blur-md p-3.5 rounded-3xl border border-slate-700/60 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-2xl shadow-md">
            🚖
          </div>
          <div>
            <div className="text-sm font-black text-white flex items-center gap-2">
              {driverProfile?.fullName || 'Rustam Haydarov'}
              <span className={`text-[9px] uppercase font-black px-2 py-0.2 rounded-md ${
                isApproved ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-400'
              }`}>
                {driverProfile?.verificationStatus}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              {driverProfile?.vehicle?.make || 'Chevrolet'} {driverProfile?.vehicle?.model || 'Cobalt'} • <b className="text-amber-400">{driverProfile?.vehicle?.plateNumber || '60 A 777 BA'}</b>
            </div>
          </div>
        </div>

        {/* Tactile Online Toggle */}
        <button
          onClick={handleToggleOnline}
          disabled={!isApproved || isActionLoading}
          className={`px-4 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-lg active:scale-95 ${
            isOnline
              ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30'
              : 'bg-slate-700 text-slate-300'
          } disabled:opacity-40`}
        >
          <Power className="w-4 h-4" />
          <span>{isOnline ? 'Liniyada' : 'Oflayn'}</span>
        </button>
      </div>

      {/* Shift Overview Metrics */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700/60">
          <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Bugungi sof daromad</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {(earningsSummary?.todayDriverEarnings || 0).toLocaleString()} <span className="text-xs font-bold">soʻm</span>
          </div>
        </div>

        <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700/60">
          <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Yigʻilgan naqd pul</div>
          <div className="text-2xl font-black text-white mt-1">
            {(earningsSummary?.todayTotalCashCollected || 0).toLocaleString()} <span className="text-xs font-bold">soʻm</span>
          </div>
        </div>
      </div>

      {/* Taximeter / Active Trip Execution Card */}
      {activeRide ? (
        <div className="bg-slate-800/90 rounded-3xl p-5 border-2 border-amber-400 space-y-4 shadow-2xl animate-in zoom-in-95">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase px-3 py-1 rounded-full bg-amber-400 text-slate-950 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping"></span>
              Safarda ({activeRide.status})
            </span>
            <div className="text-right">
              <div className="text-lg font-black text-white">
                {(Number(activeRide?.finalFareUzs || (activeRide as any)?.final_fare_uzs || activeRide?.estimatedFareUzs || (activeRide as any)?.estimated_fare_uzs || 0)).toLocaleString()} soʻm
              </div>
              <div className="text-[10px] font-bold text-amber-400">💵 Naqd toʻlov</div>
            </div>
          </div>

          {/* Passenger details */}
          <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-700 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-400 font-bold uppercase">Yoʻlovchi:</div>
              <div className="text-sm font-black text-white">{activeRide.passengerName}</div>
              <div className="text-xs text-slate-400">{activeRide.passengerPhone}</div>
            </div>
            <a
              href={`tel:${activeRide.passengerPhone}`}
              className="p-3 bg-emerald-500 text-slate-950 font-black rounded-xl shadow-md active:scale-90"
            >
              <Phone className="w-4 h-4" />
            </a>
          </div>

          {/* Live Navigation Map for Driver */}
          <div className="relative h-60 w-full rounded-2xl overflow-hidden border border-slate-700 shadow-inner">
            <InteractiveMap
              pickup={activeRide.pickup ? { lat: Number(activeRide.pickup.lat), lng: Number(activeRide.pickup.lng) } : null}
              destination={activeRide.destination ? { lat: Number(activeRide.destination.lat), lng: Number(activeRide.destination.lng) } : null}
              driverLocation={driverCurrentPos}
              approachGeometry={['driver_assigned', 'driver_en_route'].includes(activeRide.status) ? driverRouteWaypoints : null}
              routeGeometry={activeRide.status === 'in_progress' ? driverRouteWaypoints : null}
              approachDistanceKm={liveDistanceKm}
              approachDurationMinutes={liveEtaMinutes}
              vehiclePlate={driverProfile?.vehicle?.plateNumber}
              onSelectPickup={() => {}}
              onSelectDestination={() => {}}
            />

            {/* Floating Navigation HUD Header */}
            <div className="absolute top-2 left-2 right-2 z-20 bg-slate-950/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-amber-400 animate-pulse" />
                <span className="font-bold text-white">
                  {['driver_assigned', 'driver_en_route'].includes(activeRide.status) && 'Yoʻlovchi tomon harakatlaning'}
                  {activeRide.status === 'driver_arrived' && 'Yetib keldingiz · Kutmoqdasiz'}
                  {activeRide.status === 'in_progress' && 'Manzil tomon harakatlaning'}
                </span>
              </div>
              <div className="text-amber-400 font-mono font-black text-xs">
                {activeRide.status === 'driver_arrived' ? (
                  <span className="text-emerald-400 font-mono">{formatTimer(driverWaitingSeconds)}</span>
                ) : (
                  `~${liveEtaMinutes} daq (${liveDistanceKm} km)`
                )}
              </div>
            </div>
          </div>

          {/* Addresses */}
          <div className="space-y-2 text-xs bg-slate-900/60 p-3 rounded-2xl border border-slate-700/50">
            <div className="flex items-start gap-2">
              <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">A</span>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold">Chiqish:</span>
                <span className="text-white font-bold">{activeRide?.pickup?.address || (activeRide as any)?.pickupAddress || (activeRide as any)?.pickup_address || "Chiqish manzili"}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">B</span>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold">Borish:</span>
                <span className="text-white font-bold">{activeRide?.destination?.address || (activeRide as any)?.destAddress || (activeRide as any)?.dest_address || "Borish manzili"}</span>
              </div>
            </div>
          </div>

          {/* Action Step Buttons */}
          <div className="pt-2">
            {['driver_assigned', 'driver_en_route'].includes(activeRide.status) && (
              <button
                onClick={handleArrive}
                disabled={isActionLoading}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 active:scale-98 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2"
              >
                <MapPin className="w-4 h-4" />
                <span>Yetib keldim (A nuqtada)</span>
              </button>
            )}

            {activeRide.status === 'driver_arrived' && (
              <button
                onClick={handleStart}
                disabled={isActionLoading}
                className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>Yoʻlovchi oʻtirdi · Safarni boshlash</span>
              </button>
            )}

            {activeRide.status === 'in_progress' && (
              <button
                onClick={() => setShowCashCollectModal(true)}
                disabled={isActionLoading}
                className="w-full py-4 bg-amber-400 hover:bg-amber-300 active:scale-98 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 animate-pulse"
              >
                <Banknote className="w-5 h-5" />
                <span>Safarni yakunlash · Naqd pulni olish</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Standby Radar State */
        <div className="bg-slate-800/80 rounded-3xl p-6 text-center border border-slate-700/60 space-y-3">
          <div className="text-4xl animate-bounce">📡</div>
          <h3 className="text-sm font-black text-white">
            {isOnline ? 'Buyurtmalar qidirilmoqda...' : 'Siz oflayn rejimdasiz'}
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            {isOnline
              ? 'Yangi yoʻlovchi chaqirganda ekran avtomatik ochiladi va ovozli signal beradi.'
              : 'Buyurtmalarni qabul qilish uchun yuqoridagi "Liniyada" tugmasini bosing.'}
          </p>
        </div>
      )}

      {/* 4. Full-screen Incoming Offer Modal (15-second Taximeter Countdown) */}
      {incomingOffer && !activeRide && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-slate-900 rounded-3xl border-2 border-emerald-500 p-5 space-y-4 shadow-[0_0_50px_rgba(16,185,129,0.3)] animate-in zoom-in-95">
            {/* Header with Countdown Bar */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider bg-emerald-500 text-slate-950 px-3 py-1 rounded-full flex items-center gap-1.5 animate-pulse">
                <Volume2 className="w-3.5 h-3.5" />
                YANGI BUYURTMA!
              </span>
              <div className="w-8 h-8 rounded-full bg-slate-800 border-2 border-emerald-400 flex items-center justify-center font-mono font-black text-xs text-emerald-400">
                {countdownSeconds}
              </div>
            </div>

            {/* Fare and distance */}
            <div className="bg-slate-800 p-4 rounded-2xl text-center space-y-0.5 border border-slate-700">
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Naqd summa:</div>
              <div className="text-3xl font-black text-white">
                {(Number(incomingOffer?.estimatedFareUzs || (incomingOffer as any)?.estimated_fare_uzs || 0)).toLocaleString()} <span className="text-sm font-bold text-amber-400">soʻm</span>
              </div>
              <div className="text-xs text-emerald-400 font-semibold pt-1">
                Yoʻl masofasi: {incomingOffer?.distanceKm || (incomingOffer as any)?.distance_km || 0} km
              </div>
            </div>

            {/* Addresses */}
            <div className="space-y-2 text-xs bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">A</span>
                <span className="text-white font-bold">{incomingOffer?.pickup?.address || (incomingOffer as any)?.pickup_address || 'Chiqish manzili'}</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">B</span>
                <span className="text-white font-bold">{incomingOffer?.destination?.address || (incomingOffer as any)?.dest_address || 'Borish manzili'}</span>
              </div>
            </div>

            {/* Actions: Accept or Skip */}
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setIncomingOffer(null)}
                className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-xs rounded-2xl"
              >
                Oʻtkazib yuborish
              </button>
              <button
                onClick={() => handleAcceptRide(incomingOffer.id)}
                disabled={isActionLoading}
                className="flex-2 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg active:scale-98 flex items-center justify-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Qabul qilish</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Driver Cash Collection Modal */}
      {showCashCollectModal && activeRide && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-slate-900 rounded-3xl border-2 border-amber-400 p-6 space-y-4 shadow-2xl">
            <div className="text-center space-y-1">
              <div className="w-14 h-14 bg-amber-400 text-slate-950 rounded-2xl flex items-center justify-center mx-auto text-2xl font-black">
                💵
              </div>
              <h3 className="text-lg font-black text-white">Naqd pul qabul qilish</h3>
              <p className="text-xs text-slate-400">Yoʻlovchidan toʻliq naqd pul olindi</p>
            </div>

            {(() => {
              const activeFare = Number(activeRide?.finalFareUzs || (activeRide as any)?.final_fare_uzs || activeRide?.estimatedFareUzs || (activeRide as any)?.estimated_fare_uzs || 0);
              return (
                <div className="bg-slate-800 p-4 rounded-2xl space-y-2 text-xs border border-slate-700">
                  <div className="flex justify-between items-center text-sm font-black text-white">
                    <span>Qabul qilingan naqd:</span>
                    <span>{activeFare.toLocaleString()} soʻm</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-400 border-t border-slate-700 pt-2 font-semibold">
                    <span>Platforma komissiyasi (10%):</span>
                    <span className="text-rose-400">-{Math.round(activeFare * 0.1).toLocaleString()} soʻm</span>
                  </div>
                  <div className="flex justify-between items-center text-emerald-400 font-black text-sm border-t border-slate-700 pt-2">
                    <span>Sizning sof daromadingiz:</span>
                    <span>+{Math.round(activeFare * 0.9).toLocaleString()} soʻm</span>
                  </div>
                </div>
              );
            })()}

            <div className="flex gap-2">
              <button
                onClick={() => setShowCashCollectModal(false)}
                className="flex-1 py-3 bg-slate-800 text-slate-400 font-bold text-xs rounded-2xl"
              >
                Bekor qilish
              </button>
              <button
                onClick={handleCompleteCash}
                disabled={isActionLoading}
                className="flex-2 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg active:scale-95"
              >
                Tasdiqlash
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
