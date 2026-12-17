import { RoomMessageModel } from '../models/RoomMessage.js';
import { getPusher } from './pusher.js';
import { chatRoomSchema } from '@appeal-hub/contracts';

let changeStream: ReturnType<typeof RoomMessageModel.watch> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

export function startRoomMessageStream(): void {
  if (changeStream || retryTimer) return;
  const pusher = getPusher();
  if (!pusher) {
    console.warn('Pusher is not configured; room messages persist, but live delivery is disabled.');
    return;
  }

  const stream = RoomMessageModel.watch([{
    $match: {
      operationType: 'insert',
      'fullDocument.room': { $in: [...chatRoomSchema.options] },
    },
  }], { fullDocument: 'updateLookup' });
  changeStream = stream;
  stream.on('change', (change) => {
    if (change.operationType !== 'insert' || !change.fullDocument) return;
    const message = change.fullDocument;
    void pusher.trigger(`private-room-${message.room}`, 'room-message', {
      id: String(message._id),
      room: message.room,
      uid: message.uid,
      displayName: message.displayName,
      text: message.text,
      createdAt: message.createdAt.toISOString(),
    }).catch(() => console.error('Pusher failed to deliver a room message.'));
  });
  stream.on('error', () => {
    console.error('MongoDB room message Change Stream stopped; check that MongoDB runs as a replica set.');
    if (changeStream === stream) changeStream = null;
    void stream.close().catch(() => undefined).finally(() => {
      if (!retryTimer) retryTimer = setTimeout(() => {
        retryTimer = null;
        startRoomMessageStream();
      }, 5000);
    });
  });
}

export async function stopRoomMessageStream(): Promise<void> {
  const stream = changeStream;
  changeStream = null;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  if (stream) await stream.close();
}
