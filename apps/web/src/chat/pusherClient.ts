import Pusher from 'pusher-js';
import { roomMessageSchema } from '@appeal-hub/contracts';
import type { ChatRoom, RoomMessage } from '@appeal-hub/contracts';
import { firebaseAuth } from '../firebase.js';

let pusher: Pusher | null = null;
const listenerCounts = new Map<ChatRoom, number>();
type AuthorizationResult = { auth: string; channel_data?: string };
type AuthorizationCallback = (error: Error | null, result: AuthorizationResult | null) => void;
type AuthorizationParams = { socketId: string; channelName: string };

function createPusher(): Pusher | null {
  const key = import.meta.env.VITE_PUSHER_KEY;
  const cluster = import.meta.env.VITE_PUSHER_CLUSTER;
  if (!key || !cluster) return null;
  pusher ??= new Pusher(key, {
    cluster,
    channelAuthorization: {
      customHandler: async (
        params: AuthorizationParams,
        callback: AuthorizationCallback,
      ) => {
        try {
          const token = await firebaseAuth?.currentUser?.getIdToken();
          if (!token) throw new Error('Sign in before joining a chat room.');
          const response = await fetch('/api/v3/rooms/realtime/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ socket_id: params.socketId, channel_name: params.channelName }),
          });
          if (!response.ok) throw new Error('Realtime room authorization failed.');
          callback(null, await response.json());
        } catch (error) {
          callback(error instanceof Error ? error : new Error('Realtime room authorization failed.'), null);
        }
      },
    },
  });
  return pusher;
}

export function subscribeRoomMessages(room: ChatRoom, onMessage: (message: RoomMessage) => void): () => void {
  const client = createPusher();
  if (!client) return () => undefined;
  const channelName = `private-room-${room}`;
  const channel = client.subscribe(channelName);
  const handler = (value: unknown) => {
    const parsed = roomMessageSchema.safeParse(value);
    if (parsed.success && parsed.data.room === room) onMessage(parsed.data);
  };
  channel.bind('room-message', handler);
  listenerCounts.set(room, (listenerCounts.get(room) ?? 0) + 1);
  return () => {
    channel.unbind('room-message', handler);
    const remaining = Math.max(0, (listenerCounts.get(room) ?? 1) - 1);
    listenerCounts.set(room, remaining);
    if (remaining === 0) {
      listenerCounts.delete(room);
      client.unsubscribe(channelName);
    }
  };
}

export function stopRealtimeClient(): void {
  pusher?.disconnect();
  pusher = null;
  listenerCounts.clear();
}
