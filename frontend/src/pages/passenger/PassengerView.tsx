import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { InteractiveMap } from '../../components/InteractiveMap';
import { RideStatusCard } from '../../components/RideStatusCard';
import { StarRatingModal } from '../../components/StarRatingModal';
import { SupportTicketModal } from '../../components/SupportTicketModal';
import { CashReceiptModal } from '../../components/CashReceiptModal';
import { ServiceArea, LatLng, Ride, FareCalculationResult } from '../../shared/types';
import {
  MapPin, Navigation, Banknote, Clock, Sparkles,
  AlertTriangle, ArrowRight, History, LifeBuoy, Car,
  Search, ShieldCheck, Check, PhoneCall
} from 'lucide-react';

interface PlaceSuggestion {
  name: string;
  district: string;
  lat: number;
  lng: number;
}

export const PassengerView: React.FC = () => {
  const { user, token } = useAuth();
  const { t } = useLanguage();
  const { lastMessage, subscribeRide } = useSocket();

  const [activeTab, setActiveTab] = useState<'booking' | 'history' | 'support'>('booking');

  // Map and Location States
  const [pickup, setPickup] = useState<LatLng | null>({ lat: 40.8977, lng: 72.2449 }); // Poytug default
  const [pickupAddress, setPickupAddress] = useState<string>('Poytugʻ dehqon bozori');
  const [destination, setDestination] = useState<LatLng | null>({ lat: 40.9283, lng: 72.4992 }); // Paxtaobod default
  const [destAddress, setDestAddress] = useState<string>('Paxtaobod markazi');
  const [activeSelectionMode, setActiveSelectionMode] = useState<'pickup' | 'destination'>('pickup');

  // Tariff / Service Class
  const [serviceClass, setServiceClass] = useState<'econom' | 'comfort' | 'cargo'>('econom');

  // Address search suggestions
  const [pickupSuggestions, setPickupSuggestions] = useState<PlaceSuggestion[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearchingPickup, setIsSearchingPickup] = useState<boolean>(false);
  const [isSearchingDest, setIsSearchingDest] = useState<boolean>(false);
  const [showPickupDropdown, setShowPickupDropdown] = useState<boolean>(false);
  const [showDestDropdown, setShowDestDropdown] = useState<boolean>(false);

  // Service Areas & Pricing
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [estimate, setEstimate] = useState<FareCalculationResult | null>(null);
  const [isEstimating, setIsEstimating] = useState<boolean>(false);
  const [coverageError, setCoverageError] = useState<string | null>(null);

  // Active Ride
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [isRequesting, setIsRequesting] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  // Modals
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [showRatingModal, setShowRatingModal] = useState<boolean>(false);
  const [showSupportModal, setShowSupportModal] = useState<boolean>(false);
  const [recentCompletedRide, setRecentCompletedRide] = useState<Ride | null>(null);

  // History & Support
  const [rideHistory, setRideHistory] = useState<Ride[]>([]);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);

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
      if (data.success && data.hasActiveRide) {
        setActiveRide(data.ride);
        subscribeRide(data.ride.id);
      } else {
        setActiveRide(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchActiveRide();
  }, [token]);

  // 3. Handle WebSocket Real-Time Messages
  useEffect(() => {
    if (!lastMessage) return;

    if (lastMessage.type === 'ride_status_change' && lastMessage.ride) {
      if (activeRide && activeRide.id === lastMessage.rideId) {
        setActiveRide(lastMessage.ride);

        if (lastMessage.status === 'completed') {
          setRecentCompletedRide(lastMessage.ride);
          setShowReceiptModal(true);
        }
      } else if (!activeRide && lastMessage.ride.passenger_id === user?.id) {
        setActiveRide(lastMessage.ride);
      }
    }

    if (lastMessage.type === 'driver_location_update' && activeRide && activeRide.id === lastMessage.rideId) {
      setActiveRide(prev => prev ? {
        ...prev,
        driverCurrentLat: lastMessage.lat,
        driverCurrentLng: lastMessage.lng
      } : null);
    }
  }, [lastMessage]);

  // 4. Calculate Estimate whenever Pickup, Destination or ServiceClass changes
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
        // First check coverage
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

        // Then calculate fare with road geometry
        const estRes = await fetch('/api/pricing/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pickup,
            dest: destination,
            serviceClass
          })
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

    const timer = setTimeout(calculateEstimate, 250);
    return () => clearTimeout(timer);
  }, [pickup, destination, serviceClass]);

  // Search Address Suggestions
  const searchAddress = async (query: string, type: 'pickup' | 'dest') => {
    if (query.trim().length < 2) {
      if (type === 'pickup') setPickupSuggestions([]);
      else setDestSuggestions([]);
      return;
    }

    if (type === 'pickup') setIsSearchingPickup(true);
    else setIsSearchingDest(true);

    try {
      const res = await fetch(`/api/geo/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success && data.results) {
        if (type === 'pickup') {
          setPickupSuggestions(data.results);
          setShowPickupDropdown(true);
        } else {
          setDestSuggestions(data.results);
          setShowDestDropdown(true);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (type === 'pickup') setIsSearchingPickup(false);
      else setIsSearchingDest(false);
    }
  };

  // 5. Create Ride Request
  const handleRequestRide = async () => {
    if (!token) {
      alert('Iltimos, avval tizimga kiring yoki demo hisobni tanlang.');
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
          serviceClass
        })
      });
      const data = await res.json();

      if (data.success && data.ride) {
        setActiveRide(data.ride);
        subscribeRide(data.ride.id);
      } else {
        alert(data.message || 'Buyurtma berishda xatolik yuz berdi');
      }
    } catch (err) {
      alert('Server bilan aloqa uzildi');
    } finally {
      setIsRequesting(false);
    }
  };

  // 6. Cancel Ride
  const handleCancelRide = async () => {
    if (!activeRide || !token) return;
    const reason = prompt('Safarni bekor qilish sababini kiriting:', 'Rejam oʻzgardi');
    if (!reason) return;

    setIsCancelling(true);
    try {
      const res = await fetch(`/api/rides/${activeRide.id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });
      const data = await res.json();
      if (data.success) {
        setActiveRide(null);
        alert('Safar bekor qilindi.');
      } else {
        alert(data.message || 'Bekor qilishda xatolik yuz berdi');
      }
    } catch (err) {
      alert('Server bilan aloqa uzildi');
    } finally {
      setIsCancelling(false);
    }
  };

  // 7. Load History & Support Tickets
  const loadHistory = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/rides/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setRideHistory(data.history || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSupportTickets = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/support/my-tickets', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setSupportTickets(data.tickets || []);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 sm:py-6 space-y-4">
      {/* Sub tabs */}
      <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl w-fit border border-slate-200 text-xs font-bold">
        <button
          onClick={() => setActiveTab('booking')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'booking' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          {t('nav.bookRide')}
        </button>
        <button
          onClick={() => { setActiveTab('history'); loadHistory(); }}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          {t('nav.history')}
        </button>
        <button
          onClick={() => { setActiveTab('support'); loadSupportTickets(); }}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'support' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LifeBuoy className="w-3.5 h-3.5" />
          {t('nav.support')}
        </button>
      </div>

      {activeTab === 'booking' && (
        <div className="space-y-4">
          {/* Active Ride Card if ongoing */}
          {activeRide && (
            <div className="space-y-2 animate-in fade-in duration-200">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-ping" />
                Joriy faol safar:
              </div>
              <RideStatusCard
                ride={activeRide}
                onCancel={handleCancelRide}
                isCancelling={isCancelling}
              />
            </div>
          )}

          {/* Interactive Map with Real Road Line Rendering */}
          <div className="space-y-2">
            <InteractiveMap
              pickup={pickup}
              destination={destination}
              onSelectPickup={(pt, addr) => { setPickup(pt); setPickupAddress(addr); }}
              onSelectDestination={(pt, addr) => { setDestination(pt); setDestAddress(addr); }}
              driverLocation={activeRide?.driverCurrentLat && activeRide?.driverCurrentLng ? {
                lat: activeRide.driverCurrentLat,
                lng: activeRide.driverCurrentLng
              } : null}
              routeGeometry={estimate?.geometry}
              distanceKm={estimate?.distanceKm}
              durationMinutes={estimate?.durationMinutesEstimate}
              serviceAreas={serviceAreas}
              activeSelectionMode={activeSelectionMode}
              setActiveSelectionMode={setActiveSelectionMode}
            />
          </div>

          {/* Booking Inputs & Estimates (when no active ride) */}
          {!activeRide && (
            <div className="bg-white rounded-3xl p-5 shadow-xl border border-slate-200 space-y-4">
              <div className="space-y-3">
                {/* Pickup input with Autocomplete */}
                <div className="relative">
                  <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                    Chiqish manzili (A)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={pickupAddress}
                      onChange={(e) => {
                        setPickupAddress(e.target.value);
                        searchAddress(e.target.value, 'pickup');
                      }}
                      onFocus={() => setShowPickupDropdown(true)}
                      placeholder={t('booking.pickupPlaceholder')}
                      className="w-full text-xs font-semibold p-3.5 pl-10 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-amber-400 focus:outline-none transition-all"
                    />
                    <MapPin className="w-4 h-4 text-emerald-600 absolute left-3.5 top-4" />
                  </div>

                  {/* Pickup Autocomplete Dropdown */}
                  {showPickupDropdown && pickupSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-2xl shadow-2xl border border-slate-200 z-30 overflow-hidden divide-y divide-slate-100">
                      {pickupSuggestions.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setPickup({ lat: item.lat, lng: item.lng });
                            setPickupAddress(`${item.name}, ${item.district}`);
                            setShowPickupDropdown(false);
                          }}
                          className="p-3 text-xs hover:bg-amber-50 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="font-bold text-slate-800">{item.name}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-md">
                            {item.district}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Destination input with Autocomplete */}
                <div className="relative">
                  <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                    Borish manzili (B)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={destAddress}
                      onChange={(e) => {
                        setDestAddress(e.target.value);
                        searchAddress(e.target.value, 'dest');
                      }}
                      onFocus={() => setShowDestDropdown(true)}
                      placeholder={t('booking.destPlaceholder')}
                      className="w-full text-xs font-semibold p-3.5 pl-10 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-amber-400 focus:outline-none transition-all"
                    />
                    <MapPin className="w-4 h-4 text-rose-600 absolute left-3.5 top-4" />
                  </div>

                  {/* Destination Autocomplete Dropdown */}
                  {showDestDropdown && destSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-2xl shadow-2xl border border-slate-200 z-30 overflow-hidden divide-y divide-slate-100">
                      {destSuggestions.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setDestination({ lat: item.lat, lng: item.lng });
                            setDestAddress(`${item.name}, ${item.district}`);
                            setShowDestDropdown(false);
                          }}
                          className="p-3 text-xs hover:bg-amber-50 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span className="font-bold text-slate-800">{item.name}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-md">
                            {item.district}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Service Class / Tariff Selector (Yandex Go / Bolt style) */}
              <div>
                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                  Tarif va Avtomobil toifasi:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setServiceClass('econom')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      serviceClass === 'econom'
                        ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-300 shadow-sm'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <div className="text-lg">🚗</div>
                    <div className="text-xs font-black text-slate-900 mt-1">Ekonom</div>
                    <div className="text-[10px] text-slate-500">Cobalt, Damas</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceClass('comfort')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      serviceClass === 'comfort'
                        ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-300 shadow-sm'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <div className="text-lg">🚘</div>
                    <div className="text-xs font-black text-slate-900 mt-1">Komfort</div>
                    <div className="text-[10px] text-slate-500">Gentra, Yangi avto</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceClass('cargo')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      serviceClass === 'cargo'
                        ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-300 shadow-sm'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <div className="text-lg">🚚</div>
                    <div className="text-xs font-black text-slate-900 mt-1">Yuk / Sigʻimli</div>
                    <div className="text-[10px] text-slate-500">Bozor / Katta yuk</div>
                  </button>
                </div>
              </div>

              {/* Coverage Error or Warning */}
              {coverageError && (
                <div className="p-3.5 bg-rose-50 text-rose-800 rounded-2xl border border-rose-200 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{coverageError}</span>
                </div>
              )}

              {/* Fare Calculation Result Preview with Road Info */}
              {estimate && !coverageError && (
                <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs text-amber-900 font-bold uppercase tracking-wider">{t('booking.fareEstimate')}</div>
                      <div className="text-2xl font-black text-slate-900">
                        {estimate.finalFare.toLocaleString()} {t('common.sum')}
                      </div>
                    </div>
                    <div className="text-right text-xs font-semibold text-slate-600">
                      <div>Yoʻl masofasi: <b className="text-slate-900">{estimate.distanceKm} km</b></div>
                      <div>Taxminiy vaqt: <b className="text-slate-900">~{estimate.durationMinutesEstimate} daqiqa</b></div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1 border-t border-amber-200/60 pt-2 font-medium">
                    <div className="flex justify-between">
                      <span>Boshlangʻich narx:</span>
                      <span className="font-bold">{estimate.baseFare.toLocaleString()} soʻm</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Masofa tarifi ({estimate.distanceKm} km):</span>
                      <span className="font-bold">{estimate.distanceFare.toLocaleString()} soʻm</span>
                    </div>
                  </div>

                  <div className="text-[11px] font-bold text-amber-950 bg-amber-200/60 px-3 py-2 rounded-xl flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-amber-800 shrink-0" />
                    <span>Toʻlov bevosita haydovchiga naqd pul shaklida amalga oshiriladi</span>
                  </div>
                </div>
              )}

              {/* Request Ride CTA */}
              <button
                onClick={handleRequestRide}
                disabled={isRequesting || isEstimating || Boolean(coverageError)}
                className="w-full py-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-98"
              >
                {isRequesting ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin inline-block" />
                    <span>Yaqin haydovchi qidirilmoqda...</span>
                  </>
                ) : (
                  <>
                    <span>Taksini chaqirish</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl p-5 shadow-lg border border-slate-200 space-y-4">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-amber-500" />
            Safarlar tarixi
          </h3>

          {rideHistory.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">
              Hozircha yakunlangan safarlar mavjud emas
            </div>
          ) : (
            <div className="space-y-3">
              {rideHistory.map((item: any) => (
                <div key={item.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-900">
                      {new Date(item.requested_at).toLocaleDateString('uz-UZ', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg font-black">
                      {(item.final_fare_uzs || item.estimated_fare_uzs).toLocaleString()} soʻm (Naqd)
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>{item.pickup_address}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      <span>{item.destination_address}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Support Tab */}
      {activeTab === 'support' && (
        <div className="bg-white rounded-3xl p-5 shadow-lg border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-amber-500" />
              Mening murojaatlarim
            </h3>
            <button
              onClick={() => setShowSupportModal(true)}
              className="text-xs font-bold px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl transition-all"
            >
              Yangi murojaat
            </button>
          </div>

          {supportTickets.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">
              Hozircha murojaatlar yoʻq
            </div>
          ) : (
            <div className="space-y-3">
              {supportTickets.map((ticket: any) => (
                <div key={ticket.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-900">{ticket.subject}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-black ${
                      ticket.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {ticket.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{ticket.message}</p>
                  {ticket.admin_response && (
                    <div className="text-xs bg-white p-2.5 rounded-xl border border-slate-200 font-medium text-slate-800">
                      <b>Maʼmuriyat javobi:</b> {ticket.admin_response}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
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

      {/* Support Ticket Modal */}
      {showSupportModal && (
        <SupportTicketModal
          onClose={() => setShowSupportModal(false)}
          onSubmitted={() => {
            setShowSupportModal(false);
            loadSupportTickets();
          }}
        />
      )}
    </div>
  );
};
