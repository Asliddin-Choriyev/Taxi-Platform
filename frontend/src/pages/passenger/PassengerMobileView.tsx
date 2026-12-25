import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { InteractiveMap } from '../../components/InteractiveMap';
import { CashReceiptModal } from '../../components/CashReceiptModal';
import { StarRatingModal } from '../../components/StarRatingModal';
import { ServiceArea, LatLng, Ride, FareCalculationResult } from '../../shared/types';
import {
  MapPin, Navigation, Banknote, Clock, Sparkles,
  AlertTriangle, ArrowRight, Car, Search, Phone,
  MessageSquare, ShieldAlert, Check, X, ChevronUp, ChevronDown,
  RotateCcw, SlidersHorizontal, Volume2, ShieldCheck, ArrowUpDown, ChevronRight
} from 'lucide-react';

interface PlaceSuggestion {
  name: string;
  district: string;
  lat: number;
  lng: number;
}

export const PassengerMobileView: React.FC = () => {
  const { user, token } = useAuth();
  const { t } = useLanguage();
  const { lastMessage, subscribeRide } = useSocket();

  // Map & Points
  const [pickup, setPickup] = useState<LatLng | null>({ lat: 40.8977, lng: 72.2449 }); // Poytug default
  const [pickupAddress, setPickupAddress] = useState<string>('Poytugʻ markazi');
  const [destination, setDestination] = useState<LatLng | null>(null);
  const [destAddress, setDestAddress] = useState<string>('');
  const [activeSelectionMode, setActiveSelectionMode] = useState<'pickup' | 'destination'>('pickup');

  // Bottom Sheet States: 'collapsed' | 'tariff' | 'search' | 'map_pick'
  const [sheetState, setSheetState] = useState<'collapsed' | 'tariff' | 'search' | 'map_pick'>('tariff');
  const [serviceClass, setServiceClass] = useState<'econom' | 'comfort' | 'cargo'>('econom');
  const [commentForDriver, setCommentForDriver] = useState<string>('');
  const [changeNeeded, setChangeNeeded] = useState<string>('aniq'); // 'aniq' | '100k' | '200k'

  // Autocomplete Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchTarget, setSearchTarget] = useState<'pickup' | 'dest'>('dest');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // Locate Me state & pilot area notice toast
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [pilotNotice, setPilotNotice] = useState<string | null>(null);

  // Yandex Go style "Locate Me" GPS trigger handler
  const handleLocateMe = () => {
    triggerHaptic();

    if (!navigator.geolocation) {
      setPickup({ lat: 40.8977, lng: 72.2449 });
      setPickupAddress('Poytugʻ markazi, Izboskan');
      setPilotNotice('Qurilmada GPS qoʻllab-quvvatlanmaydi. Poytugʻ markazi belgilandi.');
      setTimeout(() => setPilotNotice(null), 4000);
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        const isInsideBounds = latitude >= 36.5 && latitude <= 46.0 && longitude >= 55.0 && longitude <= 75.0;

        if (isInsideBounds) {
          const point = { lat: latitude, lng: longitude };
          try {
            const res = await fetch(`/api/geo/reverse?lat=${latitude}&lng=${longitude}`);
            const data = await res.json();
            const addr = data.success && data.address ? data.address : `Joylashuv (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
            setPickup(point);
            setPickupAddress(addr);
          } catch {
            setPickup(point);
            setPickupAddress('Mening joylashuvim');
          }
        } else {
          setPickup({ lat: 40.8977, lng: 72.2449 });
          setPickupAddress('Poytugʻ markazi, Izboskan');
          setPilotNotice('GPS joylashuvi xizmat hududidan tashqarida. Poytugʻ markazi belgilandi.');
          setTimeout(() => setPilotNotice(null), 4500);
        }
      },
      () => {
        setIsLocating(false);
        setPickup({ lat: 40.8977, lng: 72.2449 });
        setPickupAddress('Poytugʻ markazi, Izboskan');
        setPilotNotice('GPS joylashuv ruxsati berilmadi. Poytugʻ markazi belgilandi.');
        setTimeout(() => setPilotNotice(null), 4000);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  // Estimates & Pricing
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [estimate, setEstimate] = useState<FareCalculationResult | null>(null);
  const [isEstimating, setIsEstimating] = useState<boolean>(false);
  const [coverageError, setCoverageError] = useState<string | null>(null);

  // Active Ride Workflow
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [driverLiveEta, setDriverLiveEta] = useState<{ distanceKm: number; etaMinutes: number; status?: string } | null>(null);
  const [driverApproachGeometry, setDriverApproachGeometry] = useState<Array<[number, number]> | null>(null);
  const [driverApproachDistKm, setDriverApproachDistKm] = useState<number | undefined>(undefined);
  const [driverApproachDurMin, setDriverApproachDurMin] = useState<number | undefined>(undefined);
  const [isRequesting, setIsRequesting] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  // Waiting Countdown & Modals
  const [freeWaitingSeconds, setFreeWaitingSeconds] = useState<number>(180);
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [showRatingModal, setShowRatingModal] = useState<boolean>(false);
  const [recentCompletedRide, setRecentCompletedRide] = useState<Ride | null>(null);
  const [quickMessageSent, setQuickMessageSent] = useState<string | null>(null);

  // Play audio chime
  const playChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.12); // E5
      osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.24); // G5
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      // Audio not permitted
    }
  };

  const triggerHaptic = () => {
    if (navigator.vibrate) navigator.vibrate(20);
  };

  // Helper to strictly check if a ride is ongoing
  const isRideOngoing = (r: Ride | null): r is Ride => Boolean(
    r && ['requested', 'searching_for_driver', 'driver_assigned', 'driver_en_route', 'driver_arrived', 'in_progress'].includes(r.status)
  );

  // 1. Fetch Service Areas
  useEffect(() => {
    fetch('/api/geo/service-areas')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.serviceAreas) {
          setServiceAreas(data.serviceAreas);
        }
      })
      .catch(console.error);
  }, []);

  // 2. Fetch Active Ride
  const fetchActiveRide = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/rides/active', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.hasActiveRide && isRideOngoing(data.ride)) {
        setActiveRide(data.ride);
        if (data.ride.pickup) {
          setPickup({ lat: Number(data.ride.pickup.lat), lng: Number(data.ride.pickup.lng) });
          setPickupAddress(data.ride.pickup.address || 'Chiqish manzili');
        }
        if (data.ride.destination) {
          setDestination({ lat: Number(data.ride.destination.lat), lng: Number(data.ride.destination.lng) });
          setDestAddress(data.ride.destination.address || 'Borish manzili');
        }
        subscribeRide(data.ride.id);
      } else {
        setActiveRide(null);
        // Show completion receipt & rating if a recently completed unrated ride exists
        if (data.success && data.unratedCompletedRide) {
          setRecentCompletedRide(data.unratedCompletedRide);
          setShowReceiptModal(true);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchActiveRide();
  }, [token]);

  // Ref to avoid dependency cycle on activeRide in socket listener
  const activeRideRef = useRef<Ride | null>(activeRide);
  activeRideRef.current = activeRide;

  // 3. Handle WebSocket Messages
  useEffect(() => {
    if (!lastMessage) return;

    if (lastMessage.type === 'ride_status_change' && lastMessage.ride) {
      const status = lastMessage.status;
      const currentActive = activeRideRef.current;

      if (status === 'completed') {
        if ((currentActive && currentActive.id === lastMessage.rideId) || lastMessage.ride.passenger_id === user?.id) {
          playChime();
          setRecentCompletedRide(lastMessage.ride);
          setShowReceiptModal(true);
          setActiveRide(null);
          return;
        }
      }

      // If ride is cancelled or expired, immediately clear activeRide state
      if (['cancelled_by_passenger', 'cancelled_by_driver', 'no_driver_available', 'expired'].includes(status)) {
        setActiveRide(null);
        return;
      }

      if (currentActive && currentActive.id === lastMessage.rideId) {
        if (isRideOngoing(lastMessage.ride)) {
          setActiveRide(lastMessage.ride);

          if (status === 'driver_assigned' || status === 'driver_arrived') {
            playChime();
            triggerHaptic();
          }
        } else {
          setActiveRide(null);
        }
      } else if (!currentActive && lastMessage.ride.passenger_id === user?.id) {
        if (isRideOngoing(lastMessage.ride)) {
          setActiveRide(lastMessage.ride);
        } else {
          setActiveRide(null);
        }
      }
    }

    if (lastMessage.type === 'driver_location_update') {
      const currentActive = activeRideRef.current;
      if (currentActive && currentActive.id === lastMessage.rideId) {
        setActiveRide(prev => prev ? {
          ...prev,
          driverCurrentLat: lastMessage.lat,
          driverCurrentLng: lastMessage.lng
        } : null);
        if (lastMessage.distanceKm !== undefined && lastMessage.etaMinutes !== undefined) {
          setDriverLiveEta({
            distanceKm: lastMessage.distanceKm,
            etaMinutes: lastMessage.etaMinutes,
            status: lastMessage.status
          });
        }
      }
    }
  }, [lastMessage, user?.id]);

  // 4. Free waiting countdown timer when driver arrives
  useEffect(() => {
    let timer: any = null;
    if (activeRide?.status === 'driver_arrived') {
      timer = setInterval(() => {
        setFreeWaitingSeconds(prev => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else {
      setFreeWaitingSeconds(180);
    }
    return () => clearInterval(timer);
  }, [activeRide?.status]);

  // 4b. Fetch real street approach route from driver's GPS to passenger's pickup location
  useEffect(() => {
    if (
      !activeRide ||
      !['driver_assigned', 'driver_en_route'].includes(activeRide.status) ||
      !activeRide.driverCurrentLat ||
      !activeRide.driverCurrentLng ||
      !pickup
    ) {
      setDriverApproachGeometry(null);
      return;
    }

    const fetchApproachRoute = async () => {
      try {
        const res = await fetch('/api/geo/route', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: { lat: activeRide.driverCurrentLat, lng: activeRide.driverCurrentLng },
            destination: { lat: pickup.lat, lng: pickup.lng }
          })
        });
        const data = await res.json();
        if (data.success && data.geometry) {
          setDriverApproachGeometry(data.geometry);
          setDriverApproachDistKm(data.distanceKm);
          setDriverApproachDurMin(data.durationMinutes);
          if (!driverLiveEta) {
            setDriverLiveEta({
              distanceKm: data.distanceKm,
              etaMinutes: data.durationMinutes,
              status: activeRide.status
            });
          }
        }
      } catch (err) {
        console.warn('Approach route error:', err);
      }
    };

    fetchApproachRoute();
  }, [activeRide?.id, activeRide?.status, activeRide?.driverCurrentLat, activeRide?.driverCurrentLng, pickup?.lat, pickup?.lng]);

  // 5. Calculate Route & Estimate
  useEffect(() => {
    if (!pickup || !destination) {
      setEstimate(null);
      setCoverageError(null);
      return;
    }

    const calculateEstimate = async () => {
      setIsEstimating(true);
      setCoverageError(null);

      try {
        const covRes = await fetch('/api/geo/validate-coverage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pickup, dest: destination })
        });
        const covData = await covRes.json();

        if (!covRes.ok || !covData.allowed) {
          setCoverageError(covData.message || 'Tanlangan manzil xizmat hududidan tashqarida');
          setEstimate(null);
          setIsEstimating(false);
          return;
        }

        const estRes = await fetch('/api/pricing/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pickup, dest: destination, serviceClass })
        });
        const estData = await estRes.json();

        if (estRes.ok && estData.success) {
          setEstimate(estData.estimate);
        } else {
          setCoverageError(estData.message || 'Narxni hisoblashda xatolik yuz berdi');
          setEstimate(null);
        }
      } catch (err) {
        setCoverageError('Server bilan aloqa uzildi');
        setEstimate(null);
      } finally {
        setIsEstimating(false);
      }
    };

    const debouncer = setTimeout(calculateEstimate, 250);
    return () => clearTimeout(debouncer);
  }, [pickup, destination, serviceClass]);

  // Live Address Search
  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch(`/api/geo/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data.success && data.results) {
        setSuggestions(data.results);
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSuggestion = (place: PlaceSuggestion) => {
    triggerHaptic();
    const point = { lat: place.lat, lng: place.lng };
    const label = `${place.name}, ${place.district}`;

    if (searchTarget === 'pickup') {
      setPickup(point);
      setPickupAddress(label);
    } else {
      setDestination(point);
      setDestAddress(label);
    }
    setSheetState('tariff');
    setSuggestions([]);
    setSearchQuery('');
  };

  // Quick Pilot Places Chips
  const popularPlaces: PlaceSuggestion[] = [
    { name: 'Poytugʻ dehqon bozori', district: 'Izboskan', lat: 40.8985, lng: 72.2517 },
    { name: 'Andijon shahar markazi (Eski shahar)', district: 'Andijon shahar', lat: 40.7821, lng: 72.3442 },
    { name: 'Paxtaobod markazi', district: 'Paxtaobod', lat: 40.9283, lng: 72.4992 },
    { name: 'Andijon Yangi bozor / Vokzal', district: 'Andijon shahar', lat: 40.7690, lng: 72.3610 },
    { name: 'Asaka markazi (Avtosanoat)', district: 'Asaka', lat: 40.6415, lng: 72.2389 },
    { name: 'Madaniyat bojxona posti', district: 'Paxtaobod', lat: 40.9240, lng: 72.4704 },
    { name: 'Logʻumbek MFY markazi', district: 'Izboskan', lat: 40.9822, lng: 72.2192 },
    { name: 'Shahrixon markaziy dehqon bozori', district: 'Shahrixon', lat: 40.7120, lng: 72.0580 }
  ];

  // Request Ride
  const handleRequestRide = async () => {
    triggerHaptic();
    if (!token) {
      alert('Iltimos, avval tizimga kiring.');
      return;
    }
    if (!pickup || !destination) return;

    setIsRequesting(true);
    try {
      const res = await fetch('/api/rides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          pickup: { ...pickup, address: pickupAddress },
          dest: { ...destination, address: destAddress },
          serviceClass,
          comment: commentForDriver,
          changeNeeded
        })
      });
      const data = await res.json();
      if (data.success && data.ride) {
        setActiveRide(data.ride);
        subscribeRide(data.ride.id);
        playChime();
      } else {
        alert(data.message || 'Buyurtma yaratib boʻlmadi');
      }
    } catch (err) {
      alert('Aloqa uzildi');
    } finally {
      setIsRequesting(false);
    }
  };

  // Cancel Ride
  const handleCancelRide = async () => {
    triggerHaptic();
    if (!activeRide || !token) return;
    if (!confirm('Haqiqatan ham safarni bekor qilmoqchimisiz?')) return;

    setIsCancelling(true);
    try {
      const res = await fetch(`/api/rides/${activeRide.id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason: 'Reja oʻzgardi' })
      });
      const data = await res.json();
      if (data.success) {
        setActiveRide(null);
      }
    } finally {
      setIsCancelling(false);
    }
  };

  const handleSendQuickMessage = (msg: string) => {
    triggerHaptic();
    setQuickMessageSent(msg);
    setTimeout(() => setQuickMessageSent(null), 3000);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-slate-100 select-none">
      {/* 1. Full-Screen Interactive Map Canvas */}
      <div className="absolute inset-0 z-0">
        <InteractiveMap
          pickup={pickup}
          destination={destination}
          onSelectPickup={(pt, addr) => { setPickup(pt); setPickupAddress(addr); }}
          onSelectDestination={(pt, addr) => { setDestination(pt); setDestAddress(addr); }}
          userLocation={pickup}
          driverLocation={activeRide?.driverCurrentLat && activeRide?.driverCurrentLng ? {
            lat: activeRide.driverCurrentLat,
            lng: activeRide.driverCurrentLng
          } : null}
          approachGeometry={['driver_assigned', 'driver_en_route'].includes(activeRide?.status || '') ? driverApproachGeometry : null}
          approachDistanceKm={driverLiveEta?.distanceKm ?? driverApproachDistKm}
          approachDurationMinutes={driverLiveEta?.etaMinutes ?? driverApproachDurMin}
          vehiclePlate={activeRide?.vehicleInfo?.plateNumber}
          routeGeometry={activeRide?.status === 'in_progress' ? estimate?.geometry : estimate?.geometry}
          distanceKm={estimate?.distanceKm}
          durationMinutes={estimate?.durationMinutesEstimate}
          serviceAreas={serviceAreas}
          onCurrentAddressChange={(addr) => {
            if (sheetState === 'map_pick') {
              if (searchTarget === 'dest') {
                setDestAddress(addr);
              } else {
                setPickupAddress(addr);
              }
            } else {
              setPickupAddress(addr);
            }
          }}
          activeSelectionMode={sheetState === 'map_pick' ? (searchTarget === 'dest' ? 'destination' : 'pickup') : 'none'}
        />
      </div>

      {/* Real-time Driver Tracking & Status Floating HUD Banners */}
      {isRideOngoing(activeRide) && ['driver_assigned', 'driver_en_route'].includes(activeRide.status) && (
        <div className="absolute top-20 left-4 right-4 z-40 bg-slate-950/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-amber-400/50 flex items-center justify-between animate-in slide-in-from-top-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center text-xl shrink-0 font-black animate-pulse">
              🚖
            </div>
            <div>
              <div className="text-[10px] font-black text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                <span>Haydovchi koʻcha boʻylab kelmoqda</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <div className="text-sm font-black text-white">
                ~{driverLiveEta?.etaMinutes ?? driverApproachDurMin ?? 3} daqiqa ({driverLiveEta?.distanceKm ?? driverApproachDistKm ?? 0.8} km)
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] text-slate-400 font-bold uppercase">Mashina</div>
            <div className="inline-flex items-center bg-white border border-slate-900 rounded px-1.5 py-0.5 mt-0.5 shadow-xs">
              <span className="text-[9px] font-black text-slate-900 border-r border-slate-900 pr-1 mr-1">60</span>
              <span className="text-[11px] font-mono font-black text-slate-950">
                {activeRide.vehicleInfo?.plateNumber ? activeRide.vehicleInfo.plateNumber.replace('60 ', '') : 'A 777 BA'}
              </span>
            </div>
          </div>
        </div>
      )}

      {isRideOngoing(activeRide) && activeRide.status === 'driver_arrived' && (
        <div className="absolute top-20 left-4 right-4 z-40 bg-emerald-950/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border-2 border-emerald-400 flex items-center justify-between animate-in bounce">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-400 text-slate-950 flex items-center justify-center text-xl shrink-0 font-black">
              📍
            </div>
            <div>
              <div className="text-xs font-black text-emerald-400 uppercase tracking-wider">Haydovchi yetib keldi!</div>
              <div className="text-xs font-bold text-white">Mashina darvoza/chiqish oldida kutmoqda</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-emerald-300 font-bold uppercase">Bepul kutish</div>
            <div className="text-xs font-mono font-black text-emerald-200 bg-emerald-900/60 px-2 py-0.5 rounded border border-emerald-700">
              {formatTimer(freeWaitingSeconds)}
            </div>
          </div>
        </div>
      )}

      {isRideOngoing(activeRide) && activeRide.status === 'in_progress' && (
        <div className="absolute top-20 left-4 right-4 z-40 bg-slate-950/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-blue-500/50 flex items-center justify-between animate-in slide-in-from-top-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xl shrink-0 font-black">
              🏁
            </div>
            <div>
              <div className="text-[10px] font-black text-blue-400 uppercase tracking-wider">Safardasiz · Manzil tomon</div>
              <div className="text-sm font-black text-white">
                Yetib borish: ~{driverLiveEta?.etaMinutes || Math.max(1, Math.round((activeRide.distanceKm || 3) / 35 * 60))} daqiqa
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-bold uppercase">Qolgan yoʻl</div>
            <div className="text-xs font-black text-amber-400">
              {driverLiveEta?.distanceKm || activeRide.distanceKm} km
            </div>
          </div>
        </div>
      )}

      {/* Floating Pilot Zone Notice Toast */}
      {pilotNotice && (
        <div className="absolute top-20 left-4 right-4 z-40 bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-slate-700 text-xs font-bold flex items-center justify-between animate-in fade-in slide-in-from-top-3">
          <div className="flex items-center gap-2.5">
            <span className="text-amber-400 text-lg">📍</span>
            <span className="leading-snug">{pilotNotice}</span>
          </div>
          <button onClick={() => setPilotNotice(null)} className="text-slate-400 hover:text-white p-1 ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. Mobile Bottom Sheet / Drawer */}
      {sheetState !== 'map_pick' && (
        <div className="mt-auto relative z-20 w-full transition-all duration-300">
          {/* Floating Yandex Go style Locate Me (GPS) button */}
          {sheetState !== 'search' && (
            <div className="absolute -top-14 right-4 z-30 flex flex-col items-end pointer-events-auto">
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                title="Mening joylashuvim (GPS)"
                className="w-12 h-12 bg-white/95 backdrop-blur-md rounded-full shadow-2xl border border-slate-200/90 flex items-center justify-center text-slate-800 hover:text-blue-600 active:scale-90 transition-all duration-200 cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.15)] group"
              >
                <Navigation className={`w-5 h-5 ${isLocating ? 'animate-spin text-blue-600' : 'text-slate-800 group-hover:text-blue-600'}`} />
              </button>
            </div>
          )}
        {/* State A: Active Ride ongoing */}
        {isRideOngoing(activeRide) ? (
          <div className="bg-white rounded-t-[32px] shadow-[0_-8px_30px_rgba(0,0,0,0.18)] border-t border-slate-200 p-5 space-y-4 animate-in slide-in-from-bottom-5 duration-300">
            {/* Sheet Handle */}
            <div className="w-12 h-1 bg-slate-300 rounded-full mx-auto -mt-1"></div>

            {/* Ride Status Header */}
            {activeRide.status === 'searching_for_driver' && (
              <div className="text-center py-4 space-y-3">
                <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                  <span className="absolute w-full h-full rounded-full bg-amber-400/30 animate-ping"></span>
                  <span className="absolute w-12 h-12 rounded-full bg-amber-400/50 animate-pulse"></span>
                  <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-black text-lg relative z-10 shadow-md">
                    🚖
                  </div>
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Haydovchi qidirilmoqda...</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Yaqin atrofdagi boʻsh taksilar xabardor qilinmoqda</p>
                </div>
                <button
                  onClick={handleCancelRide}
                  disabled={isCancelling}
                  className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
                >
                  Buyurtmani bekor qilish
                </button>
              </div>
            )}

            {/* Matched Driver Card */}
            {['driver_assigned', 'driver_en_route', 'driver_arrived', 'in_progress'].includes(activeRide.status) && (
              <div className="space-y-4">
                {/* Status Badge */}
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1.5 ${
                    activeRide.status === 'driver_arrived'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 animate-bounce'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}>
                    {activeRide.status === 'driver_assigned' && 'Haydovchi tayinlandi · Yoʻlda'}
                    {activeRide.status === 'driver_en_route' && 'Haydovchi kelmoqda'}
                    {activeRide.status === 'driver_arrived' && 'Haydovchi yetib keldi!'}
                    {activeRide.status === 'in_progress' && 'Safar davom etmoqda'}
                  </span>

                  {activeRide.status === 'driver_arrived' && (
                    <div className="text-xs font-mono font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                      Bepul kutish: {formatTimer(freeWaitingSeconds)}
                    </div>
                  )}
                </div>

                {/* Driver Info Card with Uzbek State Plate Format */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-2xl shadow-sm shrink-0">
                      🚖
                    </div>
                    <div>
                      <div className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                        {activeRide.driverName || 'Rustam Haydarov'}
                        <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                          ★ 4.95
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-medium">
                        {activeRide.vehicleInfo?.make || 'Chevrolet'} {activeRide.vehicleInfo?.model || 'Cobalt'} • {activeRide.vehicleInfo?.color || 'Oq'}
                      </div>
                      {/* Authentic Uzbek State Plate Badge */}
                      <div className="inline-flex items-center bg-white border-2 border-slate-900 rounded-md px-2 py-0.5 mt-1 shadow-xs">
                        <span className="text-[10px] font-black text-slate-900 border-r border-slate-900 pr-1 mr-1">60</span>
                        <span className="text-xs font-mono font-black tracking-wider text-slate-950">
                          {activeRide.vehicleInfo?.plateNumber ? activeRide.vehicleInfo.plateNumber.replace('60 ', '') : 'A 777 BA'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Phone Call CTA */}
                  <a
                    href={`tel:${activeRide.driverPhone || '+998935551234'}`}
                    className="w-11 h-11 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl shadow-lg flex items-center justify-center transition-all active:scale-90 shrink-0"
                  >
                    <Phone className="w-5 h-5" />
                  </a>
                </div>

                {/* Quick Message Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  {['Men chiqdim', 'Darvoza oldidaman', '1 daqiqa kuting'].map((msg, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendQuickMessage(msg)}
                      className="whitespace-nowrap px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors active:scale-95"
                    >
                      {msg}
                    </button>
                  ))}
                </div>

                {quickMessageSent && (
                  <div className="text-center text-xs font-bold text-emerald-700 bg-emerald-50 py-1.5 rounded-xl animate-in fade-in">
                    ✓ Haydovchiga yetkazildi: "{quickMessageSent}"
                  </div>
                )}

                {/* Trip Route Details */}
                <div className="text-xs bg-slate-50 p-3 rounded-2xl border border-slate-200/80 space-y-1.5">
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">A</span>
                    <span className="font-bold text-slate-800">{activeRide.pickup?.address || (activeRide as any)?.pickup_address || 'Chiqish'}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">B</span>
                    <span className="font-bold text-slate-800">{activeRide.destination?.address || (activeRide as any)?.dest_address || 'Borish'}</span>
                  </div>
                  <div className="border-t border-slate-200 pt-1.5 flex justify-between font-black text-slate-900">
                    <span>Naqd toʻlov:</span>
                    <span className="text-amber-800 font-black">
                      {(Number(activeRide?.finalFareUzs || (activeRide as any)?.final_fare_uzs || activeRide?.estimatedFareUzs || (activeRide as any)?.estimated_fare_uzs || 0)).toLocaleString()} soʻm
                    </span>
                  </div>
                </div>

                {/* Cancel button if not yet in progress */}
                {activeRide.status !== 'in_progress' && (
                  <button
                    onClick={handleCancelRide}
                    className="w-full py-2.5 text-slate-500 hover:text-rose-600 font-bold text-xs text-center transition-colors"
                  >
                    Safarni bekor qilish
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          /* State B: Booking Sheet (No active ride) */
          <div className="bg-white rounded-t-[32px] shadow-[0_-8px_30px_rgba(0,0,0,0.18)] border-t border-slate-200 p-5 space-y-3.5">
            {/* Sheet Handle with Expand/Collapse indicator */}
            <div
              onClick={() => setSheetState(prev => prev === 'collapsed' ? 'tariff' : 'collapsed')}
              className="py-2.5 -mt-2 cursor-pointer flex flex-col items-center justify-center group active:opacity-75 select-none"
              title={sheetState === 'collapsed' ? "Batafsil koʻrish uchun bosing" : "Kichraytirish uchun bosing"}
            >
              <div className="w-12 h-1.5 bg-slate-300 group-hover:bg-slate-400 rounded-full transition-colors"></div>
              {sheetState === 'collapsed' && (
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500 mt-1">
                  <span>Batafsil koʻrish</span>
                  <ChevronUp className="w-3.5 h-3.5 text-slate-500 animate-pulse" />
                </div>
              )}
            </div>

            {/* When NO destination is picked yet: Show where to & recommended places */}
            {!destination ? (
              sheetState === 'collapsed' ? (
                /* Compact preview when no destination yet and collapsed */
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div
                      onClick={() => { setSearchTarget('dest'); setSheetState('search'); }}
                      className="flex-1 bg-slate-100 hover:bg-slate-200/80 p-3 rounded-2xl flex items-center gap-3 cursor-pointer transition-all border border-slate-200"
                    >
                      <Search className="w-5 h-5 text-amber-500 shrink-0" />
                      <div className="flex-1 text-xs">
                        <div className="text-sm font-black text-slate-900">
                          Qayerga borasiz?
                        </div>
                      </div>
                      <span className="text-xs font-bold text-amber-900 bg-amber-200/80 px-2.5 py-1 rounded-xl">
                        Qidirish
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        setSearchTarget('dest');
                        setSheetState('map_pick');
                      }}
                      title="Borish manzilini xaritadan tanlash"
                      className="p-3 bg-amber-400 hover:bg-amber-500 active:scale-95 rounded-2xl border border-amber-300 shadow-sm flex items-center gap-1.5 font-black text-xs text-slate-950 shrink-0 cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-slate-950" />
                      <span>Xarita</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Full view when no destination yet */
                <div className="space-y-3">
                  {/* Current Pickup Pill */}
                  <div className="flex items-center gap-2">
                    <div
                      onClick={() => { setSearchTarget('pickup'); setSheetState('search'); }}
                      className="flex-1 flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 cursor-pointer transition-colors active:scale-98"
                    >
                      <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                      <div className="flex-1 text-xs truncate">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Chiqish manzili:</span>
                        <span className="font-bold text-slate-800 truncate block">{pickupAddress}</span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-600 bg-slate-200 hover:bg-slate-300 px-2 py-0.5 rounded-lg">
                        Qidirish
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        setSearchTarget('pickup');
                        setSheetState('map_pick');
                      }}
                      title="Chiqish manzilini xaritadan tanlash"
                      className="p-2.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-xs rounded-2xl border border-emerald-300/80 shadow-xs flex items-center gap-1 shrink-0 active:scale-95"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Xarita</span>
                    </button>
                  </div>

                  {/* Where to Search Button & Map Select */}
                  <div className="flex items-center gap-2">
                    <div
                      onClick={() => { setSearchTarget('dest'); setSheetState('search'); }}
                      className="flex-1 bg-slate-100 hover:bg-slate-200/80 p-3.5 rounded-2xl flex items-center gap-3 cursor-pointer transition-all border border-slate-200"
                    >
                      <Search className="w-5 h-5 text-amber-500 shrink-0" />
                      <div className="flex-1 text-xs">
                        <div className="text-[10px] font-black uppercase text-slate-400">Borish manzili:</div>
                        <div className="text-sm font-black text-slate-900">
                          Qayerga borasiz?
                        </div>
                      </div>
                      <span className="text-xs font-bold text-amber-900 bg-amber-200/80 px-2.5 py-1 rounded-xl">
                        Qidirish
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        setSearchTarget('dest');
                        setSheetState('map_pick');
                      }}
                      title="Borish manzilini xaritadan tanlash"
                      className="p-3.5 bg-amber-400 hover:bg-amber-500 active:scale-95 rounded-2xl border border-amber-300 shadow-sm flex items-center gap-1.5 font-black text-xs text-slate-950 shrink-0 cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-slate-950" />
                      <span>Xarita</span>
                    </button>
                  </div>

                  {/* Recommended Directions (Clean vertical list, zero overflow scrollbar) */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider px-1">
                      Tavsiya etilgan manzillar:
                    </div>
                    {popularPlaces.slice(1).map((pl, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          triggerHaptic();
                          setDestination({ lat: pl.lat, lng: pl.lng });
                          setDestAddress(`${pl.name}, ${pl.district}`);
                          setSheetState('tariff');
                        }}
                        className="p-3 rounded-2xl bg-slate-50 hover:bg-amber-50 border border-slate-200/80 flex items-center justify-between cursor-pointer transition-colors active:scale-98"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-950 flex items-center justify-center font-bold text-sm shrink-0">
                            {idx === 0 ? '🏛️' : idx === 1 ? '🌿' : '🏘️'}
                          </div>
                          <div>
                            <div className="text-xs font-black text-slate-900">{pl.name}</div>
                            <div className="text-[11px] text-slate-500 font-medium">{pl.district} tumani</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>
              )
            ) : (
              /* When destination IS picked: show route summary, tariff cards, and CTA */
              sheetState === 'collapsed' ? (
                /* Compact preview when destination is picked and sheet is collapsed */
                <div className="space-y-3">
                  <div
                    onClick={() => setSheetState('tariff')}
                    className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 text-xs truncate">
                      <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] flex items-center justify-center shrink-0">B</span>
                      <div className="truncate">
                        <span className="font-black text-slate-900 truncate block">{destAddress}</span>
                        {estimate && (
                          <span className="text-[11px] text-slate-500 font-medium">
                            {estimate.distanceKm} km · ~{estimate.durationMinutesEstimate} daqiqa
                          </span>
                        )}
                      </div>
                    </div>
                    {estimate && (
                      <div className="text-right shrink-0 ml-2">
                        <span className="text-xs font-black text-amber-900 bg-amber-100 px-2.5 py-1 rounded-xl">
                          {estimate.finalFare.toLocaleString()} soʻm
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => setSheetState('tariff')}
                    className="w-full py-3.5 bg-amber-400 hover:bg-amber-500 active:scale-98 text-slate-950 font-black text-xs uppercase tracking-wider rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <span>Tariflar va Buyurtma berish</span>
                    <ChevronUp className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                /* Full view when destination is picked and expanded ('tariff') */
                <div className="space-y-3.5">
                  {/* Route Header with Change button for BOTH Point A & Point B + Swap Button */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-start gap-2.5 text-xs flex-1 min-w-0">
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">A</span>
                        <div className="truncate flex-1">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Chiqish manzili:</span>
                          <span className="font-bold text-slate-800 truncate block">{pickupAddress}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 ml-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic();
                            setSearchTarget('pickup');
                            setSheetState('map_pick');
                          }}
                          className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 px-2.5 py-1 rounded-xl bg-emerald-100/80 hover:bg-emerald-200 transition-colors flex items-center gap-1 active:scale-95 cursor-pointer"
                          title="Chiqish manzilini xaritadan belgilash"
                        >
                          <MapPin className="w-3 h-3 text-emerald-600" />
                          <span>Xaritada</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { setSearchTarget('pickup'); setSheetState('search'); }}
                          className="text-[11px] font-bold text-slate-700 hover:text-slate-900 px-2 py-1 rounded-xl bg-slate-200/80 hover:bg-slate-300 transition-colors active:scale-95 cursor-pointer"
                        >
                          Qidirish
                        </button>
                      </div>
                    </div>

                    {/* Swap A and B button */}
                    <div className="flex items-center justify-center -my-1">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          const prevPickup = pickup;
                          const prevPickupAddr = pickupAddress;
                          setPickup(destination);
                          setPickupAddress(destAddress);
                          setDestination(prevPickup);
                          setDestAddress(prevPickupAddr);
                        }}
                        title="Chiqish va borish manzillarini almashtirish"
                        className="p-1 rounded-full bg-white border border-slate-300 text-slate-600 hover:text-amber-500 hover:border-amber-400 shadow-xs transition-all active:rotate-180 cursor-pointer"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200/70 pt-2">
                      <div className="flex items-start gap-2.5 text-xs flex-1 min-w-0">
                        <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">B</span>
                        <div className="truncate flex-1">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Borish manzili:</span>
                          <span className="font-black text-slate-900 truncate block">{destAddress}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 ml-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic();
                            setSearchTarget('dest');
                            setSheetState('map_pick');
                          }}
                          className="text-[11px] font-bold text-rose-700 hover:text-rose-800 px-2.5 py-1 rounded-xl bg-rose-100/80 hover:bg-rose-200 transition-colors flex items-center gap-1 active:scale-95 cursor-pointer"
                          title="Borish manzilini xaritadan belgilash"
                        >
                          <MapPin className="w-3 h-3 text-rose-600" />
                          <span>Xaritada</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { setSearchTarget('dest'); setSheetState('search'); }}
                          className="text-[11px] font-bold text-slate-700 hover:text-slate-900 px-2 py-1 rounded-xl bg-slate-200/80 hover:bg-slate-300 transition-colors active:scale-95 cursor-pointer"
                        >
                          Qidirish
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Tariff Selector: Mobile Cards Carousel */}
                  <div>
                    <div className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2">
                      Tarif toifasi:
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => { triggerHaptic(); setServiceClass('econom'); }}
                        className={`p-3 rounded-2xl border text-left transition-all relative ${
                          serviceClass === 'econom'
                            ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-300 shadow-sm'
                            : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="text-xl">🚗</div>
                        <div className="text-xs font-black text-slate-900 mt-1">Ekonom</div>
                        <div className="text-[10px] text-slate-500 font-medium">Cobalt, Damas</div>
                        {estimate && serviceClass === 'econom' && (
                          <div className="text-[11px] font-black text-slate-900 mt-1">
                            {estimate.finalFare.toLocaleString()} soʻm
                          </div>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => { triggerHaptic(); setServiceClass('comfort'); }}
                        className={`p-3 rounded-2xl border text-left transition-all relative ${
                          serviceClass === 'comfort'
                            ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-300 shadow-sm'
                            : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="text-xl">🚘</div>
                        <div className="text-xs font-black text-slate-900 mt-1">Komfort</div>
                        <div className="text-[10px] text-slate-500 font-medium">Gentra, Onix</div>
                        {estimate && serviceClass === 'comfort' && (
                          <div className="text-[11px] font-black text-slate-900 mt-1">
                            {estimate.finalFare.toLocaleString()} soʻm
                          </div>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => { triggerHaptic(); setServiceClass('cargo'); }}
                        className={`p-3 rounded-2xl border text-left transition-all relative ${
                          serviceClass === 'cargo'
                            ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-300 shadow-sm'
                            : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="text-xl">🚚</div>
                        <div className="text-xs font-black text-slate-900 mt-1">Yuk / Katta</div>
                        <div className="text-[10px] text-slate-500 font-medium">Bozor yuki</div>
                        {estimate && serviceClass === 'cargo' && (
                          <div className="text-[11px] font-black text-slate-900 mt-1">
                            {estimate.finalFare.toLocaleString()} soʻm
                          </div>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Payment Method & Change Options */}
                  <div className="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-2xl border border-slate-200/80">
                    <div className="flex items-center gap-2">
                      <Banknote className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-slate-800">Naqd pul</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px]">
                      {['aniq', '100k', '200k'].map((opt) => (
                        <button
                          key={opt}
                          onClick={() => { triggerHaptic(); setChangeNeeded(opt); }}
                          className={`px-2 py-1 rounded-lg font-bold transition-colors ${
                            changeNeeded === opt
                              ? 'bg-amber-400 text-slate-950 shadow-xs'
                              : 'text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {opt === 'aniq' ? 'Aniq summa' : `${opt}dan qaytim`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Coverage Warning if any */}
                  {coverageError && (
                    <div className="p-3 bg-rose-50 text-rose-800 rounded-2xl border border-rose-200 text-xs font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{coverageError}</span>
                    </div>
                  )}

                  {/* Main Order CTA Button */}
                  <button
                    onClick={handleRequestRide}
                    disabled={isRequesting || isEstimating || Boolean(coverageError)}
                    className="w-full py-4 bg-amber-400 hover:bg-amber-500 active:scale-98 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isRequesting ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin inline-block" />
                        <span>Qidirilmoqda...</span>
                      </>
                    ) : (
                      <>
                        <span>Taksini chaqirish</span>
                        {estimate && (
                          <span className="bg-slate-950 text-white text-xs px-2.5 py-0.5 rounded-lg font-mono font-bold">
                            {estimate.finalFare.toLocaleString()} soʻm
                          </span>
                        )}
                      </>
                    )}
                  </button>
                </div>
              )
            )}
          </div>
        )}
      </div>
    )}

      {/* 4. Full-Screen Search Modal for Destination / Pickup */}
      {sheetState === 'search' && (
        <div className="absolute inset-0 z-50 bg-white flex flex-col p-4 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSheetState('tariff')}
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex-1">
              <div className="text-[11px] font-black uppercase tracking-wider mb-1 flex items-center gap-1.5">
                {searchTarget === 'pickup' ? (
                  <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    🟢 Chiqish manzili (A nuqta)
                  </span>
                ) : (
                  <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                    🔴 Borish manzili (B nuqta)
                  </span>
                )}
              </div>
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder={searchTarget === 'pickup' ? "Qayerdan ketasiz? (Chiqish manzili)..." : "Qayerga borasiz? (Borish manzili)..."}
                className="w-full text-sm font-bold p-3 bg-slate-100 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Prominent "Xaritadan tanlash" Banner Button for BOTH Point A & Point B */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              setSheetState('map_pick');
            }}
            className="w-full p-3.5 bg-gradient-to-r from-amber-400 via-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 active:scale-98 text-slate-950 font-black rounded-2xl flex items-center justify-between shadow-md border border-amber-300 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center text-lg shadow-sm">
                <MapPin className="w-5 h-5 text-amber-400" />
              </div>
              <div className="text-left">
                <div className="text-sm font-black text-slate-950">Xaritadan tanlash</div>
                <div className="text-[11px] font-semibold text-slate-900/80">
                  {searchTarget === 'dest'
                    ? 'Borish manzilini (B nuqta) xaritada koʻrsatish'
                    : 'Chiqish manzilini (A nuqta) xaritada koʻrsatish'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs font-black bg-slate-950/10 px-3 py-1.5 rounded-xl">
              <span>Xaritaga oʻtish</span>
              <ChevronRight className="w-4 h-4 text-slate-950" />
            </div>
          </button>

          {/* Quick "Mening hozirgi joylashuvim" 1-tap button for Point A */}
          {searchTarget === 'pickup' && (
            <div
              onClick={() => {
                handleLocateMe();
                setSheetState('tariff');
              }}
              className="p-3.5 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200/80 flex items-center justify-between cursor-pointer transition-colors active:scale-98 shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                  <Navigation className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-black text-blue-950">Mening hozirgi joylashuvim</div>
                  <div className="text-[11px] text-blue-600 font-semibold">GPS orqali avtomatik topish</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-blue-500" />
            </div>
          )}

          {/* Quick pilot targets */}
          <div className="space-y-2 flex-1 overflow-y-auto">
            <div className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
              {searchQuery.length >= 2 ? 'Qidiruv natijalari:' : 'Tavsiya etilgan joylar:'}
            </div>

            {(suggestions.length > 0 ? suggestions : popularPlaces).map((item, idx) => (
              <div
                key={idx}
                onClick={() => handleSelectSuggestion(item)}
                className="p-3.5 rounded-2xl bg-slate-50 hover:bg-amber-50 border border-slate-200/80 flex items-center justify-between cursor-pointer transition-colors active:scale-98"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                    📍
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-900">{item.name}</div>
                    <div className="text-[10px] text-slate-500 font-semibold">{item.district}</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Map Pick Mode: Floating Top HUD & Floating Bottom Confirmation Sheet */}
      {sheetState === 'map_pick' && (
        <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between p-4">
          {/* Top Floating Guide Banner */}
          <div className="pointer-events-auto bg-slate-950/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-amber-400/60 flex items-center justify-between animate-in slide-in-from-top-3">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-sm ${
                searchTarget === 'dest' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
              }`}>
                {searchTarget === 'dest' ? 'B' : 'A'}
              </div>
              <div>
                <div className="text-xs font-black text-white">
                  {searchTarget === 'dest' ? 'Borish manzilini xaritadan belgilang' : 'Chiqish manzilini xaritadan belgilang'}
                </div>
                <div className="text-[10px] text-slate-400 font-medium">
                  Xaritani siljiting yoki kerakli joyni bosing
                </div>
              </div>
            </div>

            {/* Target Toggle: Switch between A and B right on the map */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => { triggerHaptic(); setSearchTarget('pickup'); }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                  searchTarget === 'pickup' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                A nuqta
              </button>
              <button
                type="button"
                onClick={() => { triggerHaptic(); setSearchTarget('dest'); }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                  searchTarget === 'dest' ? 'bg-rose-500 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                B nuqta
              </button>
            </div>
          </div>

          {/* Floating Bottom Confirmation Drawer */}
          <div className="pointer-events-auto bg-white rounded-3xl shadow-[0_-8px_30px_rgba(0,0,0,0.25)] border border-slate-200 p-4 space-y-3.5 animate-in slide-in-from-bottom-5">
            <div className="w-12 h-1 bg-slate-300 rounded-full mx-auto -mt-1"></div>

            {/* Selected Address Display */}
            <div className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shrink-0 shadow-sm ${
                searchTarget === 'dest' ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
              }`}>
                {searchTarget === 'dest' ? '📍' : '🟢'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  {searchTarget === 'dest' ? 'Tanlangan borish manzili (B):' : 'Tanlangan chiqish manzili (A):'}
                </div>
                <div className="text-sm font-black text-slate-900 truncate">
                  {searchTarget === 'dest' ? (destAddress || 'Xaritada nuqtani bosing...') : (pickupAddress || 'Xaritada nuqtani bosing...')}
                </div>
              </div>
            </div>

            {/* Action Buttons: Confirm & Cancel */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSheetState('tariff')}
                className="py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl transition-all active:scale-98 text-center cursor-pointer"
              >
                Bekor qilish
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic();
                  playChime();
                  setSheetState('tariff');
                }}
                className="py-3.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Shu yerni tanlash</span>
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cash Receipt Modal */}
      {showReceiptModal && recentCompletedRide && (
        <CashReceiptModal
          ride={recentCompletedRide}
          onConfirmPayment={() => {
            setShowReceiptModal(false);
            setShowRatingModal(true);
          }}
        />
      )}

      {/* Star Rating Modal */}
      {showRatingModal && recentCompletedRide && (
        <StarRatingModal
          rideId={recentCompletedRide.id}
          driverName={recentCompletedRide.driverName}
          token={token}
          onClose={() => {
            setShowRatingModal(false);
            setRecentCompletedRide(null);
            fetchActiveRide();
          }}
          onRated={() => {
            setShowRatingModal(false);
            setRecentCompletedRide(null);
            fetchActiveRide();
          }}
        />
      )}
    </div>
  );
};
