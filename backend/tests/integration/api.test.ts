import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server.js';
import { db, initDatabase } from '../../src/db/index.js';
import { seedDatabase } from '../../src/db/seed.js';

describe('End-to-End API Integration Tests', () => {
  let app: any;
  let adminToken: string;
  let passengerToken: string;
  let passengerId: string;
  let driverToken: string;
  let driverId: string;
  let rideId: string;

  beforeAll(() => {
    initDatabase();
    seedDatabase();
    // Reset existing test rides and financial ledger to ensure clean state
    db.prepare("DELETE FROM financial_ledger WHERE driver_id = 'drv_rustam'").run();
    db.prepare("DELETE FROM rides WHERE passenger_id = 'usr_passenger_demo'").run();
    app = createApp();
  });

  it('GET /api/health - should return status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/auth/login - Admin Login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        phone: '+998901234567',
        password: 'AdminPassword2026!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('admin');
    adminToken = res.body.token;
  });

  it('POST /api/auth/login - Sample Passenger Login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        phone: '+998909876543',
        password: 'PassengerPass123!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    passengerToken = res.body.token;
    passengerId = res.body.user.id;
  });

  it('POST /api/auth/login - Sample Driver Login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        phone: '+998935551234',
        password: 'DriverPass123!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    driverToken = res.body.token;
    driverId = res.body.user.driverInfo.driverId;
    expect(res.body.user.role).toBe('driver');
  });

  it('POST /api/geo/validate-coverage - should reject coordinates outside geographic bounds (e.g. Null Island / foreign coordinates)', async () => {
    const res = await request(app)
      .post('/api/geo/validate-coverage')
      .send({
        pickup: { lat: 0, lng: 0 },
        dest: { lat: 40.8977, lng: 72.2449 }
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('OUTSIDE_GEOGRAPHIC_BOUNDS');
  });

  it('POST /api/geo/validate-coverage - should allow any valid ride between regional points (e.g. Poytug to Andijan city center)', async () => {
    const res = await request(app)
      .post('/api/geo/validate-coverage')
      .send({
        pickup: { lat: 40.8977, lng: 72.2449 }, // Poytug
        dest: { lat: 40.7821, lng: 72.3442 }    // Andijan city center (Eski shahar)
      });

    expect(res.status).toBe(200);
    expect(res.body.allowed).toBe(true);
    expect(res.body.pickupArea.code).toBe('poytug');
    expect(res.body.destArea.code).toBe('regional');
  });

  it('POST /api/geo/validate-coverage - should allow valid ride between Poytug and Paxtaobod', async () => {
    const res = await request(app)
      .post('/api/geo/validate-coverage')
      .send({
        pickup: { lat: 40.8977, lng: 72.2449 }, // Poytug
        dest: { lat: 40.9283, lng: 72.4992 }    // Paxtaobod
      });

    expect(res.status).toBe(200);
    expect(res.body.allowed).toBe(true);
    expect(res.body.pickupArea.code).toBe('poytug');
    expect(res.body.destArea.code).toBe('paxtaobod');
  });

  it('POST /api/rides - Passenger creates a ride request in Poytug', async () => {
    const res = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: {
          lat: 40.8977,
          lng: 72.2449,
          address: 'Poytugʻ dehqon bozori'
        },
        dest: {
          lat: 40.9283,
          lng: 72.4992,
          address: 'Paxtaobod markazi'
        }
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.ride.status).toBe('searching_for_driver');
    expect(res.body.ride.estimated_fare_uzs).toBeGreaterThanOrEqual(8000);
    rideId = res.body.ride.id;
  });

  it('GET /api/rides/available - Online Driver sees available ride', async () => {
    const res = await request(app)
      .get('/api/rides/available')
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const found = res.body.rides.find((r: any) => r.id === rideId);
    expect(found).toBeDefined();
  });

  it('POST /api/rides/:id/accept - Driver accepts the ride atomically', async () => {
    const res = await request(app)
      .post(`/api/rides/${rideId}/accept`)
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.ride.status).toBe('driver_assigned');
    expect(res.body.ride.driver_id).toBe(driverId);
  });

  it('POST /api/rides/:id/accept - Second attempt to accept same ride must return 409 Conflict', async () => {
    const res = await request(app)
      .post(`/api/rides/${rideId}/accept`)
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('RIDE_ALREADY_ASSIGNED');
  });

  it('POST /api/rides/:id/arrive - Driver marks arrived', async () => {
    const res = await request(app)
      .post(`/api/rides/${rideId}/arrive`)
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(200);
    expect(res.body.ride.status).toBe('driver_arrived');
  });

  it('POST /api/rides/:id/start - Driver starts trip', async () => {
    const res = await request(app)
      .post(`/api/rides/${rideId}/start`)
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(200);
    expect(res.body.ride.status).toBe('in_progress');
  });

  it('POST /api/rides/:id/complete - Driver completes trip and records cash payment', async () => {
    const res = await request(app)
      .post(`/api/rides/${rideId}/complete`)
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(200);
    expect(res.body.ride.status).toBe('completed');
    expect(res.body.ride.payment_status).toBe('collected_by_driver');
  });

  it('POST /api/rides/:id/rate - Passenger rates the driver 5 stars', async () => {
    const res = await request(app)
      .post(`/api/rides/${rideId}/rate`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        rating: 5,
        comment: 'Ajoyib xizmat, haydovchi oʻz vaqtida yetib keldi!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/finance/ledger - Admin verifies financial ledger entry', async () => {
    const res = await request(app)
      .get('/api/finance/ledger')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const ledgerEntry = res.body.ledger.find((l: any) => l.ride_id === rideId);
    expect(ledgerEntry).toBeDefined();
    expect(ledgerEntry.total_fare_uzs).toBeGreaterThanOrEqual(8000);
    expect(ledgerEntry.platform_commission_uzs).toBeGreaterThan(0);
    expect(ledgerEntry.commission_status).toBe('pending_collection');
  });

  it('GET /api/admin/metrics - Admin dashboard reports real marketplace metrics', async () => {
    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.metrics.rides.completed).toBeGreaterThanOrEqual(1);
    expect(res.body.metrics.finances.totalCashFareUzs).toBeGreaterThan(0);
    expect(res.body.metrics.finances.calculatedCommissionUzs).toBeGreaterThan(0);
  });
});
