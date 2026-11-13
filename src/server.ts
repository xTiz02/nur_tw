import http from 'node:http';
import { EventEmitter } from 'node:events';
import { verifyTwitchSignature } from './security.js';
import type {
  EventSubHeaders,
  EventSubNotificationPayload,
  EventSubVerificationPayload,
  ChannelChatMessageEvent,
} from './types.js';

export interface TwitchWebhookServerOptions {
  port: number;
  secret: string;
  path?: string;
}

export class TwitchWebhookServer extends EventEmitter {
  private readonly port: number;
  private readonly secret: string;
  private readonly path: string;
  private server: http.Server | null = null;

  constructor(options: TwitchWebhookServerOptions) {
    super();
    this.port = options.port;
    this.secret = options.secret;
    this.path = options.path || '/eventsub';
  }

  public async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => this.handleRequest(req, res));

      this.server.on('error', (err) => {
        this.emit('error', err);
        reject(err);
      });

      this.server.listen(this.port, () => {
        resolve();
      });
    });
  }

  public async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => resolve());
        this.server = null;
      } else {
        resolve();
      }
    });
  }

  private handleRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    // Solo atendemos la ruta configurada (por defecto /eventsub)
    if (url.pathname !== this.path) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'text/plain' });
      res.end('Method Not Allowed');
      return;
    }

    const messageId = req.headers['twitch-eventsub-message-id'] as string;
    const messageTimestamp = req.headers['twitch-eventsub-message-timestamp'] as string;
    const messageSignature = req.headers['twitch-eventsub-message-signature'] as string;
    const messageType = req.headers['twitch-eventsub-message-type'] as EventSubHeaders['messageType'];

    if (!messageId || !messageTimestamp || !messageSignature || !messageType) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('Missing required Twitch EventSub headers');
      return;
    }

    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));

    req.on('end', () => {
      const rawBody = Buffer.concat(chunks);

      const isValid = verifyTwitchSignature(
        this.secret,
        messageId,
        messageTimestamp,
        rawBody,
        messageSignature
      );

      if (!isValid) {
        console.warn(`[TwitchWebhookServer] Firma HMAC inválida para mensaje ${messageId}`);
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden: Invalid signature');
        return;
      }

      try {
        const body = JSON.parse(rawBody.toString('utf8'));

        if (messageType === 'webhook_callback_verification') {
          const verification = body as EventSubVerificationPayload;
          console.log(`[TwitchWebhookServer] Verificación de webhook recibida para tipo: ${verification.subscription.type}`);
          this.emit('verified', verification.subscription);
          res.writeHead(200, { 'Content-Type': 'text/plain' });
          res.end(verification.challenge);
          return;
        }

        if (messageType === 'revocation') {
          console.log(`[TwitchWebhookServer] Suscripción revocada: ${body.subscription?.type}`);
          this.emit('revocation', body.subscription);
          res.writeHead(204);
          res.end();
          return;
        }

        if (messageType === 'notification') {
          const notification = body as EventSubNotificationPayload;
          const eventType = notification.subscription?.type;

          // Emitir evento genérico y evento específico
          this.emit('event', notification);
          if (eventType) {
            this.emit(eventType, notification.event, notification.subscription);
          }

          res.writeHead(204);
          res.end();
          return;
        }

        res.writeHead(400, { 'Content-Type': 'text/plain' });
        res.end('Unknown message type');
      } catch (err) {
        console.error('[TwitchWebhookServer] Error al parsear JSON del payload:', err);
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        res.end('Bad Request: Invalid JSON');
      }
    });
  }
}

