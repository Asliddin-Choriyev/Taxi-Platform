/**
 * Shared Type Definitions for Andijan Taxi Aggregation Platform
 */

export type UserRole = 'passenger' | 'driver' | 'admin';

export type ServiceAreaVerificationStatus = 
  | 'verified' 
  | 'pending_verification' 
  | 'rejected';

export type ServiceAreaOperationalStatus = 
  | 'active' 
  | 'inactive' 
  | 'temporarily_disabled' 
  | 'permanently_disabled';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ServiceArea {
  id: string;
  code: string;
  name: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  country: string;
  region: string; // e.g. "Andijon viloyati"
  district: string; // e.g. "Izboskan tumani" or "Paxtaobod tumani"
  locality: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  verificationStatus: ServiceAreaVerificationStatus;
  operationalStatus: ServiceAreaOperationalStatus;
  ambiguityNotes?: string;
  pricingConfigId?: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
}

export type DriverVerificationStatus = 
  | 'draft' 
  | 'submitted' 
  | 'under_review' 
  | 'approved' 
  | 'rejected' 
  | 'suspended';

export interface VehicleInfo {
  make: string; // e.g. Chevrolet
  model: string; // e.g. Cobalt, Lacetti, Damas, Nexia 3
  color: string;
  plateNumber: string; // e.g. 60 A 123 AA (60 is Andijan code)
  year?: number;
}

export interface DriverProfile {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  licenseNumber: string;
  verificationStatus: DriverVerificationStatus;
  rejectionReason?: string;
  isOnline: boolean;
  currentLat?: number;
  currentLng?: number;
  lastLocationUpdate?: string;
  vehicle: VehicleInfo;
  serviceAreaId?: string;
  ratingAverage: number;
  totalTrips: number;
  totalEarnings: number;
  unpaidCommission: number;
  createdAt: string;
  updatedAt: string;
}

export type RideStatus = 
  | 'requested'
  | 'searching_for_driver'
  | 'driver_assigned'
  | 'driver_en_route'
  | 'driver_arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled_by_passenger'
  | 'cancelled_by_driver'
  | 'no_driver_available'
  | 'expired'
  | 'disputed';

export interface LocationPoint {
  lat: number;
  lng: number;
  address: string;
  localityId?: string;
}

export interface PricingConfig {
  id: string;
  name: string;
  serviceAreaId?: string; // null means global default
  baseFareUzs: number; // e.g. 5,000 UZS
  pricePerKmUzs: number; // e.g. 2,000 UZS / km
  minimumFareUzs: number; // e.g. 8,000 UZS
  waitingPricePerMinuteUzs: number; // e.g. 500 UZS / min
  commissionPercent: number; // e.g. 10%
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FareCalculationResult {
  distanceKm: number;
  durationMinutesEstimate: number;
  baseFare: number;
  distanceFare: number;
  calculatedFare: number;
  finalFare: number;
  commissionPercent: number;
  platformCommission: number;
  driverEarnings: number;
  pricingConfigId: string;
  isEstimated: boolean;
  routingMethod: 'osrm' | 'haversine_road_factor';
  geometry?: Array<[number, number]>;
  serviceClass?: 'econom' | 'comfort' | 'cargo';
}

export interface Ride {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerPhone: string;
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  vehicleInfo?: VehicleInfo;
  
  pickup: LocationPoint;
  destination: LocationPoint;
  
  status: RideStatus;
  distanceKm: number;
  estimatedFareUzs: number;
  finalFareUzs?: number;
  
  platformCommissionUzs?: number;
  driverEarningsUzs?: number;
  
  paymentMethod: 'cash';
  paymentStatus: 'pending' | 'collected_by_driver' | 'waived';
  commissionStatus: 'pending_collection' | 'collected' | 'waived';
  
  pricingConfigSnapshot: PricingConfig;
  
  cancellationReason?: string;
  cancelledBy?: string;
  
  driverCurrentLat?: number;
  driverCurrentLng?: number;
  
  requestedAt: string;
  assignedAt?: string;
  arrivedAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  
  rating?: number;
  ratingComment?: string;
}

export interface RideEvent {
  id: string;
  rideId: string;
  fromStatus: RideStatus | null;
  toStatus: RideStatus;
  actorId: string;
  actorRole: UserRole | 'system';
  reason?: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userRole: UserRole;
  userName: string;
  userPhone: string;
  rideId?: string;
  category: 'fare_dispute' | 'driver_behavior' | 'passenger_behavior' | 'lost_item' | 'service_area' | 'technical_issue' | 'other';
  subject: string;
  description: string;
  status: 'open' | 'in_investigation' | 'resolved' | 'closed';
  adminNotes?: string;
  adminResponse?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialLedgerEntry {
  id: string;
  rideId: string;
  driverId: string;
  passengerId: string;
  totalFareUzs: number;
  cashCollectedByDriverUzs: number;
  driverEarningsUzs: number;
  platformCommissionUzs: number;
  commissionCollectedUzs: number;
  commissionStatus: 'pending_collection' | 'collected' | 'waived';
  reconciledAt?: string;
  reconciledBy?: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  entityType: 'driver' | 'passenger' | 'ride' | 'service_area' | 'pricing' | 'support' | 'finance';
  entityId: string;
  oldValue?: string;
  newValue?: string;
  reason?: string;
  timestamp: string;
}
