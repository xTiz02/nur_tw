export interface EventSubHeaders {
  messageId: string;
  messageTimestamp: string;
  messageSignature: string;
  messageType: 'notification' | 'webhook_callback_verification' | 'revocation';
}

export interface EventSubSubscription {
  id: string;
  status: string;
  type: string;
  version: string;
  condition: Record<string, string>;
  transport: {
    method: string;
    callback: string;
  };
  created_at: string;
  cost?: number;
}

export interface EventSubVerificationPayload {
  subscription: EventSubSubscription;
  challenge: string;
}

export interface ChatMessageFragment {
  type: 'text' | 'cheermote' | 'emote' | 'mention';
  text: string;
  cheermote?: {
    prefix: string;
    bits: number;
    tier: number;
  };
  emote?: {
    id: string;
    emote_set_id: string;
    owner_id: string;
    format: string[];
  };
  mention?: {
    user_id: string;
    user_name: string;
    user_login: string;
  };
}

export interface ChannelChatMessageEvent {
  broadcaster_user_id: string;
  broadcaster_user_login: string;
  broadcaster_user_name: string;
  chatter_user_id: string;
  chatter_user_login: string;
  chatter_user_name: string;
  message_id: string;
  message: {
    text: string;
    fragments: ChatMessageFragment[];
  };
  color?: string;
  badges?: Array<{ id: string; info: string; set_id: string }>;
  message_type?: string;
  cheer?: { bits: number };
}

export interface EventSubNotificationPayload<T = any> {
  subscription: EventSubSubscription;
  event: T;
}

export interface EventSubWsMetadata {
  message_id: string;
  message_type:
    | 'session_welcome'
    | 'session_keepalive'
    | 'notification'
    | 'session_reconnect'
    | 'revocation';
  message_timestamp: string;
  subscription_type?: string;
  subscription_version?: string;
}

export interface EventSubWsSession {
  id: string;
  status: string;
  connected_at: string;
  keepalive_timeout_seconds: number;
  reconnect_url: string | null;
}

export interface EventSubWsMessage<T = any> {
  metadata: EventSubWsMetadata;
  payload: {
    session?: EventSubWsSession;
    subscription?: EventSubSubscription;
    event?: T;
  };
}


