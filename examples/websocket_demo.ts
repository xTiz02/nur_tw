import { TwitchWebSocketClient } from '../src/websocket_client.js';
import type { ChannelChatMessageEvent } from '../src/types.js';

const WS_URL = process.env.TWITCH_WS_URL || 'ws://127.0.0.1:8080/ws';

async function main() {
  const client = new TwitchWebSocketClient({
    url: WS_URL,
    autoReconnect: true,
  });

  // 1. Conexión establecida con éxito (handshake session_welcome)
  client.on('welcome', (session) => {
    console.log('\n================================================================');
    console.log(`🔌 [Twitch EventSub WebSocket] Conectado exitosamente!`);
    console.log(`   Session ID: ${session.id}`);
    console.log(`   Keepalive Timeout: ${session.keepalive_timeout_seconds}s`);
    console.log(`   URL: ${WS_URL}`);
    console.log('================================================================');
    console.log('\nPuedes disparar eventos desde otra terminal ejecutando:');
    console.log('\n  1) Simular evento con Twitch CLI (Cheer / Bits):');
    console.log(`     twitch event trigger cheer --transport=websocket`);
    console.log('\n  2) Simular evento con Twitch CLI (Sub Message con texto):');
    console.log(`     twitch event trigger channel.subscription.message --transport=websocket`);
    console.log('\n  3) Simular evento con Twitch CLI (Follow):');
    console.log(`     twitch event trigger channel.follow --transport=websocket`);
    console.log('\nEsperando eventos por WebSocket... (Presiona Ctrl+C para salir)\n');
  });

  // 2. Escuchar mensajes de chat (channel.chat.message)
  client.on('channel.chat.message', (event: ChannelChatMessageEvent) => {
    console.log('\n💬 [CHAT WS] Mensaje de chat recibido vía WebSocket:');
    console.log(`   Canal: #${event.broadcaster_user_name}`);
    console.log(`   Usuario: ${event.chatter_user_name} (${event.chatter_user_login})`);
    console.log(`   Texto: "${event.message.text}"`);
    if (event.badges && event.badges.length > 0) {
      console.log(`   Badges: ${event.badges.map((b) => b.set_id).join(', ')}`);
    }
  });

  // 3. Escuchar mensajes de suscripción (channel.subscription.message)
  client.on('channel.subscription.message', (event: any) => {
    console.log('\n⭐ [SUB MESSAGE WS] Mensaje de suscripción vía WebSocket:');
    console.log(`   Usuario: ${event.user_name}`);
    console.log(`   Tier: ${event.tier}`);
    console.log(`   Meses acumulados: ${event.cumulative_months}`);
    console.log(`   Mensaje: "${event.message?.text || '(sin mensaje)'}"`);
  });

  // 4. Escuchar Cheers / Bits (channel.cheer)
  client.on('channel.cheer', (event: any) => {
    console.log('\n💎 [CHEER WS] Bits recibidos vía WebSocket:');
    console.log(`   Usuario: ${event.is_anonymous ? 'Anónimo' : event.user_name}`);
    console.log(`   Bits: ${event.bits}`);
    console.log(`   Mensaje: "${event.message}"`);
  });

  // 5. Escuchar Followers (channel.follow)
  client.on('channel.follow', (event: any) => {
    console.log('\n❤️ [FOLLOW WS] Nuevo seguidor vía WebSocket:');
    console.log(`   Usuario: ${event.user_name}`);
    console.log(`   Canal: ${event.broadcaster_user_name}`);
  });

  // 6. Escuchar cualquier otro evento genérico
  client.on('event', (payload: any) => {
    const type = payload.subscription?.type;
    if (
      ![
        'channel.chat.message',
        'channel.subscription.message',
        'channel.cheer',
        'channel.follow',
      ].includes(type)
    ) {
      console.log(`\n🔔 [EVENTO WS ${type}] recibido:`);
      console.log(JSON.stringify(payload.event, null, 2));
    }
  });

  client.on('disconnected', ({ code, reason }) => {
    console.log(`⚠️ WebSocket desconectado (código: ${code}, razón: ${reason || 'ninguna'}). Reconectando...`);
  });

  client.on('error', (err) => {
    console.error('❌ Error en WebSocket:', err.message);
  });

  console.log(`Conectando a ${WS_URL}...`);
  client.connect();
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});

