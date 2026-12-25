import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { AuthUser } from '../middleware/auth.js';
import { db } from '../db/index.js';
import { haversineDistanceKm } from '../utils/geo.js';

interface ExtendedWebSocket extends WebSocket {
  user?: AuthUser;
  subscribedRides?: Set<string>;
  isAlive?: boolean;
}

let wss: WebSocketServer | null = null;
const clients = new Set<ExtendedWebSocket>();

export function initWebSocketServer(server: Server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: ExtendedWebSocket, req) => {
    ws.isAlive = true;
    ws.subscribedRides = new Set<string>();
    clients.add(ws);

    // Heartbeat ping
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    // Authenticate via initial message
    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message.toString());

        if (data.type === 'auth') {
          const token = data.token;
          if (token) {
            try {
              const decoded = jwt.verify(token, config.jwtSecret) as AuthUser;
              ws.user = decoded;
              ws.send(JSON.stringify({ type: 'auth_success', user: { id: decoded.id, role: decoded.role } }));
            } catch (err) {
              ws.send(JSON.stringify({ type: 'auth_error', message: 'Token yaroqsiz' }));
            }
          }
        }

        if (data.type === 'subscribe_ride' && data.rideId) {
          ws.subscribedRides?.add(data.rideId);
          ws.send(JSON.stringify({ type: 'subscribed_ride', rideId: data.rideId }));
        }

        if (data.type === 'unsubscribe_ride' && data.rideId) {
          ws.subscribedRides?.delete(data.rideId);
        }

        // Handle live driver location update via WebSocket
        if (data.type === 'driver_location_update' && data.rideId && data.lat !== undefined && data.lng !== undefined) {
          try {
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            db.prepare(`
              UPDATE rides
              SET driver_current_lat = ?, driver_current_lng = ?
              WHERE id = ?
            `).run(lat, lng, data.rideId);

            const ride: any = db.prepare('SELECT * FROM rides WHERE id = ?').get(data.rideId);
            let distanceKm = 0;
            let etaMinutes = 1;
            let targetLabel = 'pickup';

            if (ride) {
              let targetLat = Number(ride.pickup_lat);
              let targetLng = Number(ride.pickup_lng);

              if (ride.status === 'in_progress') {
                targetLat = Number(ride.dest_lat);
                targetLng = Number(ride.dest_lng);
                targetLabel = 'destination';
              }

              if (targetLat && targetLng) {
                distanceKm = parseFloat((haversineDistanceKm(lat, lng, targetLat, targetLng) * 1.3).toFixed(2));
                etaMinutes = Math.max(1, Math.round((distanceKm / 35) * 60));
              }

              broadcastDriverLocation(data.rideId, lat, lng, new Date().toISOString(), {
                distanceKm,
                etaMinutes,
                targetLabel,
                status: ride.status
              });
            }
          } catch (locErr) {
            // Ignore individual location error
          }
        }
      } catch (err) {
        // Ignore malformed JSON
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });

    ws.on('error', () => {
      clients.delete(ws);
    });
  });

  // Periodic heartbeat interval
  const interval = setInterval(() => {
    if (!wss) return;
    for (const ws of clients) {
      if (ws.isAlive === false) {
        clients.delete(ws);
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(interval);
  });

  console.log('[WebSocket] Real-time engine initialized on /ws');
}

/**
 * Broadcast new ride request to all connected online drivers
 */
export function broadcastNewRideRequest(ride: any) {
  const payload = JSON.stringify({
    type: 'new_ride_offer',
    ride
  });

  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN && client.user?.role === 'driver') {
      client.send(payload);
    }
  }
}

/**
 * Broadcast ride state update to subscribers of that ride (passenger, driver, admin)
 */
export function broadcastRideUpdate(rideId: string, status: string, ride: any) {
  const payload = JSON.stringify({
    type: 'ride_status_change',
    rideId,
    status,
    ride
  });

  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      if (client.subscribedRides?.has(rideId) || client.user?.role === 'admin') {
        client.send(payload);
      }
    }
  }
}

/**
 * Broadcast driver's real-time location to the passenger tracking this ride
 */
export function broadcastDriverLocation(
  rideId: string,
  lat: number,
  lng: number,
  timestamp: string,
  extra?: Record<string, any>
) {
  const payload = JSON.stringify({
    type: 'driver_location_update',
    rideId,
    lat,
    lng,
    timestamp,
    ...extra
  });

  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN && client.subscribedRides?.has(rideId)) {
      client.send(payload);
    }
  }
}
