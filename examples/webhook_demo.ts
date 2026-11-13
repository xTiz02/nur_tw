import { TwitchWebhookServer } from '../src/server.js';
import type { ChannelChatMessageEvent } from '../src/types.js';

const PORT = parseInt(process.env.PORT || '8085', 10);
const SECRET = process.env.TWITCH_WEBHOOK_SECRET || 'mi_secreto_super_seguro_123456789';
const PATH = '/eventsub';

async function main() {
  const server = new TwitchWebhookServer({
    port: PORT,
    secret: SECRET,
    path: PATH,
  });

  // 1. Escuchar eventos de mensajes de chat (channel.chat.message)
  server.on('channel.chat.message', (event: ChannelChatMessageEvent) => {
    console.log('\n💬 [CHAT] Mensaje recibido en el stream:');
    console.log(`   Canal: #${event.broadcaster_user_name}`);
    console.log(`   Usuario: ${event.chatter_user_name} (${event.chatter_user_login})`);
    console.log(`   Texto: "${event.message.text}"`);
    if (event.badges && event.badges.length > 0) {
      console.log(`   Badges: ${event.badges.map((b) => b.set_id).join(', ')}`);
    }
  });

  // 2. Escuchar mensajes de suscripción (channel.subscription.message)
  server.on('channel.subscription.message', (event: any) => {
    console.log('\n⭐ [SUB MESSAGE] Mensaje de suscripción recibido:');
    console.log(`   Usuario: ${event.user_name}`);
    console.log(`   Tier: ${event.tier}`);
    console.log(`   Meses acumulados: ${event.cumulative_months}`);
    console.log(`   Mensaje: "${event.message?.text || '(sin mensaje)'}"`);
  });

  // 3. Escuchar Cheers / Bits (channel.cheer)
  server.on('channel.cheer', (event: any) => {
    console.log('\n💎 [CHEER] Bits recibidos:');
    console.log(`   Usuario: ${event.is_anonymous ? 'Anónimo' : event.user_name}`);
    console.log(`   Bits: ${event.bits}`);
    console.log(`   Mensaje: "${event.message}"`);
  });

  // 4. Escuchar Followers (channel.follow)
  server.on('channel.follow', (event: any) => {
    console.log('\n❤️ [FOLLOW] Nuevo seguidor:');
    console.log(`   Usuario: ${event.user_name}`);
    console.log(`   Canal: ${event.broadcaster_user_name}`);
  });

  // 5. Escuchar cualquier otro evento genérico
  server.on('event', (payload) => {
    const type = payload.subscription?.type;
    if (
      ![
        'channel.chat.message',
        'channel.subscription.message',
        'channel.cheer',
        'channel.follow',
      ].includes(type)
    ) {
      console.log(`\n🔔 [EVENTO ${type}] recibido:`);
      console.log(JSON.stringify(payload.event, null, 2));
    }
  });

  // 6. Verificación de suscripción (handshake)
  server.on('verified', (sub) => {
    console.log(`\n✅ [HANDSHAKE] Suscripción verificada exitosamente: ${sub.type} (id: ${sub.id})`);
  });

  await server.start();

  console.log('================================================================');
  console.log(`🚀 [Twitch EventSub Webhook Server] activo en http://localhost:${PORT}${PATH}`);
  console.log(`🔑 Secreto configurado: ${SECRET}`);
  console.log('================================================================');
  console.log('\nPuedes probarlo desde otra terminal ejecutando:');
  console.log(`\n  1) Probar Verificación de suscripción:`);
  console.log(`     twitch event verify-subscription subscribe -F http://localhost:${PORT}${PATH} -s ${SECRET}`);
  console.log(`\n  2) Simular evento con Twitch CLI (Cheer / Bits):`);
  console.log(`     twitch event trigger cheer -F http://localhost:${PORT}${PATH} -s ${SECRET}`);
  console.log(`\n  3) Simular evento con Twitch CLI (Sub Message con texto):`);
  console.log(`     twitch event trigger channel.subscription.message -F http://localhost:${PORT}${PATH} -s ${SECRET}`);
  console.log(`\n  4) Simular evento de chat de stream (script simulador):`);
  console.log(`     npm run demo:chat`);
  console.log('\nEsperando eventos... (Presiona Ctrl+C para salir)\n');
}

main().catch((err) => {
  console.error('Error iniciando el servidor:', err);
  process.exit(1);
});

