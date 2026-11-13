import { EventEmitter } from 'node:events';
import WebSocket from 'ws';
import type {
  EventSubWsMessage,
  EventSubWsSession,
  ChannelChatMessageEvent,
} from './types.js';

export interface TwitchWebSocketClientOptions {
  url?: string;
  autoReconnect?: boolean;
}

export class TwitchWebSocketClient extends EventEmitter {
  private url: string;
  private autoReconnect: boolean;
  private ws: WebSocket | null = null;
  private session: EventSubWsSession | null = null;
  private keepaliveTimer: NodeJS.Timeout | null = null;
  private reconnecting = false;

  constructor(options: TwitchWebSocketClientOptions = {}) {
    super();
    this.url = options.url || 'ws://127.0.0.1:8080/ws';
    this.autoReconnect = options.autoReconnect ?? true;
  }

  public get sessionId(): string | null {
    return this.session?.id || null;
  }

  public get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN && this.session !== null;
  }

  public connect(): void {
    if (this.ws) {
      this.disconnect();
    }

    this.ws = new WebSocket(this.url);

    this.ws.on('open', () => {
      // Conexión TCP abierta; Twitch debe enviar session_welcome en breve
      this.emit('socket_open');
    });

    this.ws.on('message', (data: WebSocket.RawData) => {
      this.handleMessage(data.toString('utf8'));
    });

    this.ws.on('close', (code, reason) => {
      this.clearKeepalive();
      const reasonStr = reason.toString('utf8');
      this.emit('disconnected', { code, reason: reasonStr });

      if (this.autoReconnect && !this.reconnecting) {
        this.reconnecting = true;
        setTimeout(() => {
          this.reconnecting = false;
          this.connect();
        }, 2000);
      }
    });

    this.ws.on('error', (err) => {
      this.emit('error', err);
    });
  }

  public disconnect(): void {
    this.autoReconnect = false;
    this.clearKeepalive();
    if (this.ws) {
      this.ws.terminate();
      this.ws = null;
    }
    this.session = null;
  }

  private handleMessage(raw: string): void {
    try {
      const msg: EventSubWsMessage = JSON.parse(raw);
      const { metadata, payload } = msg;

      switch (metadata.message_type) {
        case 'session_welcome': {
          if (payload.session) {
            this.session = payload.session;
            this.resetKeepalive(payload.session.keepalive_timeout_seconds);
            this.emit('connected', this.session);
            this.emit('welcome', this.session);
          }
          break;
        }

        case 'session_keepalive': {
          if (this.session) {
            this.resetKeepalive(this.session.keepalive_timeout_seconds);
          }
          this.emit('keepalive');
          break;
        }

        case 'notification': {
          if (this.session) {
            this.resetKeepalive(this.session.keepalive_timeout_seconds);
          }
          const subType = metadata.subscription_type;
          this.emit('event', payload);
          if (subType) {
            this.emit(subType, payload.event, payload.subscription);
          }
          break;
        }

        case 'session_reconnect': {
          const reconnectUrl = payload.session?.reconnect_url;
          if (reconnectUrl) {
            this.emit('reconnecting', reconnectUrl);
            this.url = reconnectUrl;
            this.connect();
          }
          break;
        }

        case 'revocation': {
          this.emit('revocation', payload.subscription);
          break;
        }
      }
    } catch (err) {
      this.emit('error', err);
    }
  }

  private resetKeepalive(timeoutSeconds: number): void {
    this.clearKeepalive();
    // Margen de gracia adicional de 3 segundos
    const ms = (timeoutSeconds + 3) * 1000;
    this.keepaliveTimer = setTimeout(() => {
      this.emit('timeout', 'Keepalive no recibido en el tiempo esperado');
      if (this.ws) {
        this.ws.terminate();
      }
    }, ms);
  }

  private clearKeepalive(): void {
    if (this.keepaliveTimer) {
      clearTimeout(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
  }
}

