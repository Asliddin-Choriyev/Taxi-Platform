import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { ServiceArea, LatLng } from '../shared/types';
import { Navigation, Route as RouteIcon, Loader2 } from 'lucide-react';

interface InteractiveMapProps {
  pickup: LatLng | null;
  destination: LatLng | null;
  onSelectPickup: (point: LatLng, address: string) => void;
  onSelectDestination: (point: LatLng, address: string) => void;
  driverLocation?: LatLng | null;
  userLocation?: LatLng | null;
  vehiclePlate?: string;
  routeGeometry?: Array<[number, number]> | null;
  approachGeometry?: Array<[number, number]> | null;
  distanceKm?: number;
  durationMinutes?: number;
  approachDistanceKm?: number;
  approachDurationMinutes?: number;
  serviceAreas?: ServiceArea[];
  onCurrentAddressChange?: (address: string) => void;
  activeSelectionMode?: 'pickup' | 'destination' | 'none';
  setActiveSelectionMode?: (mode: 'pickup' | 'destination') => void;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  pickup,
  destination,
  onSelectPickup,
  onSelectDestination,
  driverLocation,
  userLocation,
  vehiclePlate,
  routeGeometry,
  approachGeometry,
  distanceKm,
  durationMinutes,
  approachDistanceKm,
  approachDurationMinutes,
  serviceAreas = [],
  onCurrentAddressChange,
  activeSelectionMode = 'none'
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const userGpsMarkerRef = useRef<L.Marker | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const routeOutlineRef = useRef<L.Polyline | null>(null);
  const circlesRef = useRef<L.Circle[]>([]);

  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [isMapDragging, setIsMapDragging] = useState<boolean>(false);

  // Synchronized refs to eliminate stale closure bugs during map animations / fitBounds
  const activeSelectionModeRef = useRef(activeSelectionMode);
  activeSelectionModeRef.current = activeSelectionMode;

  const destinationRef = useRef(destination);
  destinationRef.current = destination;

  const routeGeometryRef = useRef(routeGeometry);
  routeGeometryRef.current = routeGeometry;

  const isUserDraggingRef = useRef(false);

  const onSelectPickupRef = useRef(onSelectPickup);
  onSelectPickupRef.current = onSelectPickup;

  const onSelectDestinationRef = useRef(onSelectDestination);
  onSelectDestinationRef.current = onSelectDestination;

  const onCurrentAddressChangeRef = useRef(onCurrentAddressChange);
  onCurrentAddressChangeRef.current = onCurrentAddressChange;

  // Reverse geocoding helper
  const reverseGeocode = useCallback(async (lat: number, lng: number): Promise<string> => {
    setIsGeocoding(true);
    try {
      const res = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lng}`);
      const data = await res.json();
      if (data.success && data.address) {
        return data.address;
      }
    } catch (err) {
      console.warn('Geocoding error:', err);
    } finally {
      setIsGeocoding(false);
    }
    return `Manzil (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }, []);

  const reverseGeocodeRef = useRef(reverseGeocode);
  reverseGeocodeRef.current = reverseGeocode;

  // 1. Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Default center: Poytug / Northern Andijan
    const initialLat = pickup?.lat ?? 40.8977;
    const initialLng = pickup?.lng ?? 72.2449;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: false,
      attributionControl: false
    });

    // Clean OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(map);

    // Map drag listeners for Center Pin interaction (Yandex Go / Bolt style)
    // Only manual user dragging triggers center pin pickup updates!
    map.on('dragstart', () => {
      isUserDraggingRef.current = true;
      setIsMapDragging(true);
    });

    map.on('dragend', () => {
      setIsMapDragging(false);
    });

    map.on('movestart', () => {
      if (isUserDraggingRef.current) {
        setIsMapDragging(true);
      }
    });

    map.on('moveend', async () => {
      // Programmatic moves (fitBounds, flyTo) do NOT trigger isUserDraggingRef
      if (isUserDraggingRef.current) {
        isUserDraggingRef.current = false;
        setIsMapDragging(false);

        const center = map.getCenter();
        if (center.lat >= 36.5 && center.lat <= 46.0 && center.lng >= 55.0 && center.lng <= 75.0) {
          const address = await reverseGeocodeRef.current(center.lat, center.lng);

          if (activeSelectionModeRef.current === 'destination') {
            onSelectDestinationRef.current({ lat: center.lat, lng: center.lng }, address);
            if (onCurrentAddressChangeRef.current) {
              onCurrentAddressChangeRef.current(address);
            }
          } else if (activeSelectionModeRef.current === 'pickup' || (!destinationRef.current && (!routeGeometryRef.current || routeGeometryRef.current.length === 0))) {
            onSelectPickupRef.current({ lat: center.lat, lng: center.lng }, address);
            if (onCurrentAddressChangeRef.current) {
              onCurrentAddressChangeRef.current(address);
            }
          }
        }
      }
    });

    // Map tap handler
    map.on('click', async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      const address = await reverseGeocodeRef.current(lat, lng);

      if (activeSelectionModeRef.current === 'destination') {
        onSelectDestinationRef.current({ lat, lng }, address);
        if (onCurrentAddressChangeRef.current) {
          onCurrentAddressChangeRef.current(address);
        }
        map.panTo([lat, lng], { animate: true });
      } else if (activeSelectionModeRef.current === 'pickup') {
        onSelectPickupRef.current({ lat, lng }, address);
        if (onCurrentAddressChangeRef.current) {
          onCurrentAddressChangeRef.current(address);
        }
        map.panTo([lat, lng], { animate: true });
      } else {
        // In idle booking mode, clicking on the map sets or updates destination
        onSelectDestinationRef.current({ lat, lng }, address);
        if (onCurrentAddressChangeRef.current) {
          onCurrentAddressChangeRef.current(address);
        }
      }
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Programmatic smooth fly when pickup changes (from search modal, chips, or Locate Me button)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !pickup) return;

    if (!destinationRef.current && (!routeGeometryRef.current || routeGeometryRef.current.length === 0)) {
      map.flyTo([pickup.lat, pickup.lng], 15, { animate: true, duration: 0.8 });
    }
  }, [pickup?.lat, pickup?.lng]);

  // 2. Render subtle service area boundaries
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    circlesRef.current.forEach(c => c.remove());
    circlesRef.current = [];

    serviceAreas.forEach(area => {
      const lat = area.centerLat ?? (area as any).center_lat;
      const lng = area.centerLng ?? (area as any).center_lng;
      const radius = area.radiusMeters ?? (area as any).radius_meters;
      const vStatus = area.verificationStatus ?? (area as any).verification_status;
      const opStatus = area.operationalStatus ?? (area as any).operational_status;

      if (lat === undefined || lng === undefined) return;
      const isVerified = vStatus === 'verified' && opStatus === 'active';

      const circle = L.circle([lat, lng], {
        radius: radius || 3000,
        color: isVerified ? '#10b981' : '#f59e0b',
        weight: 1.5,
        dashArray: isVerified ? undefined : '5, 5',
        fillColor: isVerified ? '#10b981' : '#f59e0b',
        fillOpacity: isVerified ? 0.04 : 0.02
      }).addTo(map);

      circlesRef.current.push(circle);
    });
  }, [serviceAreas]);

  // Programmatic smooth fly when selection mode changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (activeSelectionMode === 'destination' && destination) {
      map.flyTo([destination.lat, destination.lng], 15, { animate: true, duration: 0.6 });
    } else if (activeSelectionMode === 'pickup' && pickup) {
      map.flyTo([pickup.lat, pickup.lng], 15, { animate: true, duration: 0.6 });
    }
  }, [activeSelectionMode]);

  // 3a. Render Pickup Marker (A) when route / destination is active
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const hasRouteOrDest = Boolean(
      destination ||
      (routeGeometry && routeGeometry.length > 0) ||
      driverLocation ||
      (approachGeometry && approachGeometry.length > 0)
    );

    if (pickup && hasRouteOrDest && activeSelectionMode !== 'pickup') {
      if (!pickupMarkerRef.current) {
        const pickupIcon = L.divIcon({
          className: 'custom-pin-pickup',
          html: `
            <div style="position:relative; display:flex; flex-direction:column; align-items:center;">
              <div style="background:#0f172a; color:#10b981; font-size:9px; font-weight:900; font-family:sans-serif; padding:1px 6px; border-radius:6px; border:1px solid #10b981; margin-bottom:2px; white-space:nowrap; box-shadow:0 2px 6px rgba(0,0,0,0.4);">
                Klient (A)
              </div>
              <div style="background:#10b981; color:white; width:36px; height:36px; border-radius:50%; border:3px solid white; box-shadow:0 4px 14px rgba(16,185,129,0.5); display:flex; align-items:center; justify-content:center; font-weight:900; font-size:16px;">
                A
              </div>
              <div style="width:0; height:0; border-left:6px solid transparent; border-right:6px solid transparent; border-top:8px solid #10b981; margin-top:-2px;"></div>
            </div>
          `,
          iconSize: [60, 60],
          iconAnchor: [30, 58]
        });
        pickupMarkerRef.current = L.marker([pickup.lat, pickup.lng], { icon: pickupIcon, draggable: true, zIndexOffset: 900 }).addTo(map);

        pickupMarkerRef.current.on('dragend', async (e: any) => {
          const pos = e.target.getLatLng();
          const address = await reverseGeocode(pos.lat, pos.lng);
          onSelectPickup({ lat: pos.lat, lng: pos.lng }, address);
          if (onCurrentAddressChange) onCurrentAddressChange(address);
        });
      } else {
        pickupMarkerRef.current.setLatLng([pickup.lat, pickup.lng]);
      }
    } else if (pickupMarkerRef.current) {
      pickupMarkerRef.current.remove();
      pickupMarkerRef.current = null;
    }
  }, [pickup, destination, routeGeometry, approachGeometry, driverLocation, activeSelectionMode, reverseGeocode, onSelectPickup, onCurrentAddressChange]);

  // 3b. Render Destination Marker (B)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (destination && activeSelectionMode !== 'destination') {
      if (!destMarkerRef.current) {
        const destIcon = L.divIcon({
          className: 'custom-pin-dest',
          html: `
            <div style="position:relative; display:flex; flex-direction:column; align-items:center;">
              <div style="background:#ef4444; color:white; width:36px; height:36px; border-radius:50%; border:3px solid white; box-shadow:0 4px 12px rgba(239,68,68,0.4); display:flex; align-items:center; justify-content:center; font-weight:900; font-size:15px;">B</div>
              <div style="width:0; height:0; border-left:6px solid transparent; border-right:6px solid transparent; border-top:8px solid #ef4444; margin-top:-2px;"></div>
            </div>
          `,
          iconSize: [36, 44],
          iconAnchor: [18, 44]
        });
        destMarkerRef.current = L.marker([destination.lat, destination.lng], { icon: destIcon, draggable: true }).addTo(map);

        destMarkerRef.current.on('dragend', async (e) => {
          const pos = e.target.getLatLng();
          const address = await reverseGeocode(pos.lat, pos.lng);
          onSelectDestination({ lat: pos.lat, lng: pos.lng }, address);
        });
      } else {
        destMarkerRef.current.setLatLng([destination.lat, destination.lng]);
      }
    } else if (destMarkerRef.current) {
      destMarkerRef.current.remove();
      destMarkerRef.current = null;
    }
  }, [destination, activeSelectionMode, reverseGeocode, onSelectDestination]);

  // 4. Render Road Route Polyline (OSRM Koʻcha burilish chizigʻi)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (routePolylineRef.current) {
      routePolylineRef.current.remove();
      routePolylineRef.current = null;
    }
    if (routeOutlineRef.current) {
      routeOutlineRef.current.remove();
      routeOutlineRef.current = null;
    }

    if (routeGeometry && routeGeometry.length >= 2) {
      // Glow outline
      routeOutlineRef.current = L.polyline(routeGeometry as L.LatLngExpression[], {
        color: '#1e3a8a',
        weight: 8,
        opacity: 0.4,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      // Core royal blue route line
      routePolylineRef.current = L.polyline(routeGeometry as L.LatLngExpression[], {
        color: '#2563eb',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      // Smoothly fit bounds to show the entire route
      map.fitBounds(routePolylineRef.current.getBounds(), {
        paddingTopLeft: [50, 100],
        paddingBottomRight: [50, 260],
        maxZoom: 15,
        animate: true
      });
    }
  }, [routeGeometry]);

  // 4b. Real Street Approach Polyline (OSRM Ko'cha yo'nalishi)
  const approachOutlineRef = useRef<L.Polyline | null>(null);
  const approachPolylineRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (approachOutlineRef.current) {
      approachOutlineRef.current.remove();
      approachOutlineRef.current = null;
    }
    if (approachPolylineRef.current) {
      approachPolylineRef.current.remove();
      approachPolylineRef.current = null;
    }

    if (approachGeometry && approachGeometry.length >= 2) {
      // Glow outline for approach route along real streets
      approachOutlineRef.current = L.polyline(approachGeometry as L.LatLngExpression[], {
        color: '#b45309',
        weight: 9,
        opacity: 0.35,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      // Core amber street route line following every street turn
      approachPolylineRef.current = L.polyline(approachGeometry as L.LatLngExpression[], {
        color: '#f59e0b',
        weight: 6,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      // Smoothly fit bounds so both driver and pickup are fully framed on the map
      map.fitBounds(approachPolylineRef.current.getBounds(), {
        paddingTopLeft: [50, 80],
        paddingBottomRight: [50, 240],
        maxZoom: 16,
        animate: true
      });
    }
  }, [approachGeometry]);

  // 5. Driver Location Marker with sleek animated car icon
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (driverLocation && driverLocation.lat && driverLocation.lng) {
      const plate = vehiclePlate || '60 A 777 BA';
      if (!driverMarkerRef.current) {
        const carIcon = L.divIcon({
          className: 'driver-car-marker-container',
          html: `
            <div style="position:relative; display:flex; flex-direction:column; align-items:center;">
              <div style="background:#0f172a; color:#fbbf24; width:42px; height:42px; border-radius:50%; border:3px solid #fbbf24; box-shadow:0 6px 18px rgba(0,0,0,0.5); display:flex; align-items:center; justify-content:center; font-size:20px; transition:transform 0.4s ease;">
                🚖
              </div>
              <div style="background:#0f172a; color:#f8fafc; font-size:9px; font-weight:900; font-family:monospace; padding:1px 5px; border-radius:6px; border:1px solid #fbbf24; margin-top:2px; white-space:nowrap; box-shadow:0 2px 6px rgba(0,0,0,0.4);">
                ${plate}
              </div>
            </div>
          `,
          iconSize: [60, 60],
          iconAnchor: [30, 25]
        });
        driverMarkerRef.current = L.marker([driverLocation.lat, driverLocation.lng], { icon: carIcon, zIndexOffset: 1000 }).addTo(map);
      } else {
        driverMarkerRef.current.setLatLng([driverLocation.lat, driverLocation.lng]);
      }
    } else {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.remove();
        driverMarkerRef.current = null;
      }
    }
  }, [driverLocation?.lat, driverLocation?.lng, vehiclePlate]);

  // 6. User GPS Live Pulsating Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userLocation && userLocation.lat && userLocation.lng) {
      if (!userGpsMarkerRef.current) {
        const userIcon = L.divIcon({
          className: 'user-live-gps-dot',
          html: `
            <div style="position:relative; width:22px; height:22px; display:flex; align-items:center; justify-content:center;">
              <span style="position:absolute; width:100%; height:100%; border-radius:50%; background:rgba(37,99,235,0.3); animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
              <span style="width:14px; height:14px; border-radius:50%; background:#2563eb; border:3px solid white; box-shadow:0 2px 8px rgba(37,99,235,0.6); display:block;"></span>
            </div>
          `,
          iconSize: [22, 22],
          iconAnchor: [11, 11]
        });
        userGpsMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 500 }).addTo(map);
      } else {
        userGpsMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
      }
    } else if (userGpsMarkerRef.current) {
      userGpsMarkerRef.current.remove();
      userGpsMarkerRef.current = null;
    }
  }, [userLocation?.lat, userLocation?.lng]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Fullscreen Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Interactive Center Pin (Yandex Go / Bolt style - active in destination selection, pickup selection, or initial booking) */}
      {(
        (activeSelectionMode === 'destination') ||
        (activeSelectionMode === 'pickup') ||
        (!destination && (!routeGeometry || routeGeometry.length === 0) && !driverLocation && (!approachGeometry || approachGeometry.length === 0))
      ) && (
        <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
          <div className={`transition-transform duration-200 flex flex-col items-center -translate-y-6 ${
            isMapDragging ? '-translate-y-9 scale-110' : ''
          }`}>
            {/* Tooltip badge */}
            <div className="bg-slate-950 text-white text-[11px] font-black px-3 py-1 rounded-full shadow-xl border border-slate-700 whitespace-nowrap mb-1 flex items-center gap-1.5 animate-in fade-in">
              <span className={`w-2 h-2 rounded-full ${activeSelectionMode === 'destination' ? 'bg-rose-500' : 'bg-emerald-400'} animate-ping`}></span>
              <span>
                {activeSelectionMode === 'destination'
                  ? 'Borish manzili shu yerga (B)'
                  : 'Mashinani shu yerga chaqirasiz (A)'}
              </span>
            </div>

            {/* Pin head */}
            <div className={`w-8 h-8 rounded-full border-3 border-white shadow-2xl flex items-center justify-center font-black text-white text-xs ${
              activeSelectionMode === 'destination' ? 'bg-rose-600' : 'bg-emerald-500'
            }`}>
              {activeSelectionMode === 'destination' ? 'B' : 'A'}
            </div>
            {/* Pin pointer tip */}
            <div className={`w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[8px] -mt-0.5 ${
              activeSelectionMode === 'destination' ? 'border-t-rose-600' : 'border-t-emerald-500'
            }`}></div>
            {/* Shadow under pin */}
            <div className="w-3.5 h-1.5 bg-black/40 rounded-full blur-[1px] mt-0.5"></div>
          </div>
        </div>
      )}

      {/* Floating Route Info Badge (when road is calculated) */}
      {routeGeometry && routeGeometry.length > 0 && distanceKm !== undefined && (
        <div className="absolute top-24 left-4 z-20 bg-slate-950/90 backdrop-blur-md text-white px-3.5 py-2 rounded-2xl shadow-xl border border-slate-800 flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-3">
          <RouteIcon className="w-4 h-4 text-blue-400" />
          <span>Yoʻl: <b className="text-amber-400 font-black">{distanceKm} km</b> (~{durationMinutes} daqiqa)</span>
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
        </div>
      )}

      {/* Floating Approach Route Info Badge (when driver is on the way to passenger) */}
      {approachGeometry && approachGeometry.length > 0 && approachDistanceKm !== undefined && (
        <div className="absolute top-24 left-4 z-20 bg-slate-950/95 backdrop-blur-md text-white px-3.5 py-2 rounded-2xl shadow-xl border border-amber-500/40 flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-3">
          <span className="text-base">🚖</span>
          <span>Yoʻl: <b className="text-amber-400 font-black">{approachDistanceKm} km</b> (~{approachDurationMinutes} daqiqa)</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        </div>
      )}

      {/* Geocoding Loading Indicator */}
      {isGeocoding && (
        <div className="absolute top-24 right-4 z-20 bg-white/95 backdrop-blur-md text-slate-800 px-3 py-1.5 rounded-full shadow-lg border border-slate-200 flex items-center gap-2 text-xs font-bold animate-in fade-in">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
          <span>Manzil aniqlanmoqda...</span>
        </div>
      )}
    </div>
  );
};
