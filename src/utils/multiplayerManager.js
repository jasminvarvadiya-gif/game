import Peer from 'peerjs';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'turborush-';
export const MAX_PLAYERS = 4;

export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

/**
 * Deterministic PRNG (Mulberry32) so all multiplayer racers share
 * identical traffic, ramps, nitro pads, and coin layouts.
 */
export function createSeededRng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class MultiplayerManager {
  constructor() {
    this.peer = null;
    this.isHost = false;
    this.roomCode = '';
    this.myId = '';
    this.connections = new Map(); // peerId -> DataConnection (Host stores guests; Guest stores host)
    this.players = new Map(); // peerId -> { id, name, isHost, vehicleId, vehicleMode, vehicleColor, ready, state }
    this.callbacks = {};
    this.lastSendTime = 0;
  }

  setCallbacks(callbacks) {
    this.callbacks = callbacks || {};
  }

  emitRoster() {
    const list = Array.from(this.players.values());
    this.callbacks.onRosterChange?.(list);
    if (this.isHost) {
      this.broadcast({ type: 'roster_update', players: list });
    }
  }

  broadcast(msg, excludePeerId = null) {
    this.connections.forEach((conn, peerId) => {
      if (peerId !== excludePeerId && conn.open) {
        try {
          conn.send(msg);
        } catch {
          // Ignore transient send failures
        }
      }
    });
  }

  createRoom(hostProfile) {
    this.destroy();
    this.isHost = true;
    const code = generateRoomCode();
    this.roomCode = code;
    const peerId = `${PEER_PREFIX}${code}`;

    this.callbacks.onStatusChange?.('Creating room...');

    this.peer = new Peer(peerId);

    this.peer.on('open', (id) => {
      this.myId = id;
      this.players.set(id, {
        id,
        name: hostProfile.name || 'Host',
        isHost: true,
        vehicleId: hostProfile.vehicleId,
        vehicleMode: hostProfile.vehicleMode,
        vehicleColor: hostProfile.vehicleColor,
        ready: true,
        state: {
          laneX: 0,
          zDistance: 0,
          yJump: 0,
          leanAngle: 0,
          isBoosting: false,
          isCrashed: false,
          score: 0,
        },
      });
      this.callbacks.onStatusChange?.('Room Ready! Share code with friends.');
      this.emitRoster();
    });

    this.peer.on('connection', (conn) => {
      if (this.players.size >= MAX_PLAYERS) {
        conn.on('open', () => {
          conn.send({ type: 'room_full' });
          setTimeout(() => conn.close(), 150);
        });
        return;
      }

      conn.on('open', () => {
        this.connections.set(conn.peer, conn);
      });

      conn.on('data', (data) => {
        this.handleHostMessage(conn.peer, data);
      });

      conn.on('close', () => {
        this.connections.delete(conn.peer);
        this.players.delete(conn.peer);
        this.emitRoster();
      });
    });

    this.peer.on('error', (err) => {
      if (err?.type === 'unavailable-id') {
        // Retry once with a fresh code
        this.createRoom(hostProfile);
        return;
      }
      this.callbacks.onError?.(err?.message || 'PeerJS connection error');
    });

    return code;
  }

  joinRoom(rawCode, guestProfile) {
    this.destroy();
    this.isHost = false;
    const cleanCode = String(rawCode || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');

    if (cleanCode.length !== 5) {
      this.callbacks.onError?.('Please enter a valid 5-character Room Code.');
      return;
    }

    this.roomCode = cleanCode;
    const hostPeerId = `${PEER_PREFIX}${cleanCode}`;
    this.callbacks.onStatusChange?.('Connecting to room...');

    this.peer = new Peer();

    this.peer.on('open', (id) => {
      this.myId = id;
      const conn = this.peer.connect(hostPeerId, { reliable: false });
      this.connections.set(hostPeerId, conn);

      const connectTimeout = setTimeout(() => {
        if (!conn.open) {
          this.callbacks.onError?.('Room not found or Host is offline.');
          this.destroy();
        }
      }, 7000);

      conn.on('open', () => {
        clearTimeout(connectTimeout);
        conn.send({
          type: 'join',
          profile: {
            id: this.myId,
            name: guestProfile.name || 'Racer',
            vehicleId: guestProfile.vehicleId,
            vehicleMode: guestProfile.vehicleMode,
            vehicleColor: guestProfile.vehicleColor,
          },
        });
        this.callbacks.onJoinedRoom?.(cleanCode);
        this.callbacks.onStatusChange?.('Connected! Waiting for Host to start...');
      });

      conn.on('data', (data) => {
        this.handleGuestMessage(data);
      });

      conn.on('close', () => {
        clearTimeout(connectTimeout);
        this.callbacks.onRoomClosed?.('Host closed the room.');
      });

      conn.on('error', () => {
        clearTimeout(connectTimeout);
        this.callbacks.onError?.('Could not connect to room.');
      });
    });

    this.peer.on('error', () => {
      this.callbacks.onError?.('Room not found. Check the 5-character code.');
    });
  }

  handleHostMessage(senderId, data) {
    if (!data || typeof data !== 'object') return;

    if (data.type === 'join') {
      const p = data.profile || {};
      this.players.set(senderId, {
        id: senderId,
        name: (p.name || 'Racer').slice(0, 14),
        isHost: false,
        vehicleId: p.vehicleId || 'cyber_coupe',
        vehicleMode: p.vehicleMode || 'car',
        vehicleColor: p.vehicleColor || '#2563eb',
        ready: true,
        state: {
          laneX: 0,
          zDistance: 0,
          yJump: 0,
          leanAngle: 0,
          isBoosting: false,
          isCrashed: false,
          score: 0,
        },
      });
      this.emitRoster();
    } else if (data.type === 'update_vehicle') {
      const existing = this.players.get(senderId);
      if (existing) {
        existing.vehicleId = data.vehicleId;
        existing.vehicleMode = data.vehicleMode;
        existing.vehicleColor = data.vehicleColor;
        this.emitRoster();
      }
    } else if (data.type === 'player_state') {
      const existing = this.players.get(senderId);
      if (existing) {
        existing.state = data.state;
        this.callbacks.onRemoteState?.(senderId, data.state);
        // Relay to all other guests
        this.broadcast({ type: 'player_state', id: senderId, state: data.state }, senderId);
      }
    }
  }

  handleGuestMessage(data) {
    if (!data || typeof data !== 'object') return;

    if (data.type === 'room_full') {
      this.callbacks.onError?.('Room is full (max 4 players).');
      this.destroy();
    } else if (data.type === 'roster_update') {
      this.players.clear();
      (data.players || []).forEach((p) => this.players.set(p.id, p));
      this.callbacks.onRosterChange?.(Array.from(this.players.values()));
    } else if (data.type === 'race_start' || data.type === 'rematch') {
      this.callbacks.onRaceStart?.(data.raceSeed, data.startTimestamp);
    } else if (data.type === 'player_state') {
      const existing = this.players.get(data.id);
      if (existing) {
        existing.state = data.state;
      }
      this.callbacks.onRemoteState?.(data.id, data.state);
    }
  }

  updateMyVehicle(profile) {
    const me = this.players.get(this.myId);
    if (me) {
      me.vehicleId = profile.vehicleId;
      me.vehicleMode = profile.vehicleMode;
      me.vehicleColor = profile.vehicleColor;
    }
    if (this.isHost) {
      this.emitRoster();
    } else {
      this.broadcast({
        type: 'update_vehicle',
        vehicleId: profile.vehicleId,
        vehicleMode: profile.vehicleMode,
        vehicleColor: profile.vehicleColor,
      });
    }
  }

  startRace(isRematch = false) {
    if (!this.isHost) return;
    const raceSeed = Math.floor(Math.random() * 999999) + 1;
    const startTimestamp = Date.now() + 400;
    // Reset all player states
    this.players.forEach((p) => {
      p.state = {
        laneX: 0,
        zDistance: 0,
        yJump: 0,
        leanAngle: 0,
        isBoosting: false,
        isCrashed: false,
        score: 0,
      };
    });
    const payload = {
      type: isRematch ? 'rematch' : 'race_start',
      raceSeed,
      startTimestamp,
    };
    this.broadcast(payload);
    this.callbacks.onRaceStart?.(raceSeed, startTimestamp);
  }

  sendLocalState(state) {
    const now = performance.now();
    // Throttle to ~25 Hz (40ms) unless crashed
    if (!state.isCrashed && now - this.lastSendTime < 40) return;
    this.lastSendTime = now;

    const me = this.players.get(this.myId);
    if (me) me.state = state;

    if (this.isHost) {
      this.broadcast({ type: 'player_state', id: this.myId, state });
    } else {
      this.broadcast({ type: 'player_state', state });
    }
  }

  destroy() {
    this.connections.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore
      }
    });
    this.connections.clear();
    this.players.clear();
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }
    this.roomCode = '';
    this.myId = '';
    this.isHost = false;
  }
}

export const multiplayerManager = new MultiplayerManager();
