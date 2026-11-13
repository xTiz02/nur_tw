import crypto from 'node:crypto';

/**
 * Verifica la firma HMAC-SHA256 de una notificación de Twitch EventSub.
 *
 * Twitch concatena: message_id + message_timestamp + raw_body
 * y calcula el HMAC-SHA256 usando el secreto configurado en el webhook.
 */
export function verifyTwitchSignature(
  secret: string,
  messageId: string,
  messageTimestamp: string,
  rawBody: Buffer | string,
  signatureHeader: string
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }

  // Prevenir ataques de repetición: descartar mensajes con más de 10 minutos de antigüedad si se desea
  const messageTime = new Date(messageTimestamp).getTime();
  if (isNaN(messageTime)) {
    return false;
  }

  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(messageId);
  hmac.update(messageTimestamp);
  hmac.update(rawBody);

  const expectedSignature = `sha256=${hmac.digest('hex')}`;

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  const actualBuffer = Buffer.from(signatureHeader, 'utf8');

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

