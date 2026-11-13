import crypto from 'node:crypto';
import http from 'node:http';

const PORT = parseInt(process.env.PORT || '8085', 10);
const SECRET = process.env.TWITCH_WEBHOOK_SECRET || 'mi_secreto_super_seguro_123456789';
const PATH = '/eventsub';

const chatterName = process.argv[2] || 'Piero';
const messageText = process.argv.slice(3).join(' ') || '¡Hola Nila! ¿Cómo va el directo de hoy?';

const payload = {
  subscription: {
    id: crypto.randomUUID(),
    status: 'enabled',
    type: 'channel.chat.message',
    version: '1',
    condition: {
      broadcaster_user_id: '12345678',
      user_id: '87654321',
    },
    transport: {
      method: 'webhook',
      callback: `http://localhost:${PORT}${PATH}`,
    },
    created_at: new Date().toISOString(),
    cost: 0,
  },
  event: {
    broadcaster_user_id: '12345678',
    broadcaster_user_login: 'nila_streamer',
    broadcaster_user_name: 'Nila',
    chatter_user_id: '87654321',
    chatter_user_login: chatterName.toLowerCase(),
    chatter_user_name: chatterName,
    message_id: crypto.randomUUID(),
    message: {
      text: messageText,
      fragments: [
        {
          type: 'text',
          text: messageText,
        },
      ],
    },
    color: '#9146FF',
    badges: [
      { id: 'subscriber', info: '12', set_id: 'subscriber' },
      { id: 'vip', info: '1', set_id: 'vip' },
    ],
    message_type: 'text',
  },
};

const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
const messageId = crypto.randomUUID();
const messageTimestamp = new Date().toISOString();

// Calcular HMAC SHA256
const hmac = crypto.createHmac('sha256', SECRET);
hmac.update(messageId);
hmac.update(messageTimestamp);
hmac.update(rawBody);
const signature = `sha256=${hmac.digest('hex')}`;

console.log(`📤 Enviando webhook simulado de chat (${chatterName}: "${messageText}")...`);

const req = http.request(
  {
    hostname: 'localhost',
    port: PORT,
    path: PATH,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Twitch-Eventsub-Message-Id': messageId,
      'Twitch-Eventsub-Message-Timestamp': messageTimestamp,
      'Twitch-Eventsub-Message-Signature': signature,
      'Twitch-Eventsub-Message-Type': 'notification',
      'Content-Length': rawBody.length,
    },
  },
  (res) => {
    console.log(`📥 Respuesta del webhook server: Status ${res.statusCode} ${res.statusMessage}`);
    if (res.statusCode === 204 || res.statusCode === 200) {
      console.log('✅ ¡Evento de chat entregado y verificado con éxito!');
    } else {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => console.log('Detalle error:', data));
    }
  }
);

req.on('error', (err) => {
  console.error('❌ Error conectando al webhook server:', err.message);
  console.log('Asegúrate de que el servidor esté corriendo con: npm run demo:webhook');
});

req.write(rawBody);
req.end();

