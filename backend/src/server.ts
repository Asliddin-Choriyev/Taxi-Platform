import http from 'http';
import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { initDatabase } from './db/index.js';
import { initWebSocketServer } from './realtime/socket.js';
import { errorHandler } from './middleware/error.js';

// Routers
import { authRouter } from './modules/auth/auth.router.js';
import { geoRouter } from './modules/geography/geo.router.js';
import { pricingRouter } from './modules/pricing/pricing.router.js';
import { driverRouter } from './modules/drivers/driver.router.js';
import { rideRouter } from './modules/rides/ride.router.js';
import { financeRouter } from './modules/finance/finance.router.js';
import { supportRouter } from './modules/support/support.router.js';
import { adminRouter } from './modules/admin/admin.router.js';

export function createApp() {
  const app = express();

  // Middleware
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json());

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'andijon-taxi-backend',
      timestamp: new Date().toISOString()
    });
  });

  // API Routes
  app.use('/api/auth', authRouter);
  app.use('/api/geo', geoRouter);
  app.use('/api/pricing', pricingRouter);
  app.use('/api/drivers', driverRouter);
  app.use('/api/rides', rideRouter);
  app.use('/api/finance', financeRouter);
  app.use('/api/support', supportRouter);
  app.use('/api/admin', adminRouter);

  // Global Error Handler
  app.use(errorHandler);

  return app;
}

export function startServer() {
  initDatabase();

  const app = createApp();
  const server = http.createServer(app);

  initWebSocketServer(server);

  server.listen(config.port, () => {
    console.log(`[Andijon Taxi Backend] Server listening on http://localhost:${config.port}`);
    console.log(`[Andijon Taxi Backend] Database: ${config.dbPath}`);
  });

  return server;
}

if (process.argv[1]?.endsWith('server.ts') || process.argv[1]?.endsWith('server.js')) {
  startServer();
}
