import { Router } from 'express';
import { chatRoomSchema, roomMessageInputSchema } from '@appeal-hub/contracts';
import { requireFirebaseUser } from '../middleware/firebaseAuth.js';
import { ApiError } from '../middleware/errors.js';
import { RoomMessageModel } from '../models/RoomMessage.js';
import { config } from '../config.js';
import { getPusher } from '../services/pusher.js';

export const roomsRouter = Router();
roomsRouter.use(requireFirebaseUser);

roomsRouter.get('/:room/messages', async (req, res) => {
  const room = chatRoomSchema.safeParse(req.params.room);
  if (!room.success) throw new ApiError(404, 'ROOM_NOT_FOUND', 'The requested room does not exist.');
  const messages = await RoomMessageModel.find({ room: room.data }).sort({ createdAt: -1 }).limit(100).lean().exec();
  res.json({ messages: messages.reverse().map((message) => ({
    id: String(message._id), room: message.room, uid: message.uid,
    displayName: message.displayName, text: message.text, createdAt: message.createdAt.toISOString(),
  })) });
});

roomsRouter.post('/:room/messages', async (req, res) => {
  const room = chatRoomSchema.safeParse(req.params.room);
  if (!room.success) throw new ApiError(404, 'ROOM_NOT_FOUND', 'The requested room does not exist.');
  const input = roomMessageInputSchema.safeParse(req.body);
  if (!input.success) throw new ApiError(400, 'INVALID_MESSAGE', 'Message text must contain 1 to 2000 characters.');
  const auth = res.locals.auth as { uid: string; email?: string; name?: string };
  const displayName = (auth.name ?? auth.email?.split('@')[0] ?? 'Community member')
    .replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, 120) || 'Community member';
  const message = await RoomMessageModel.create({ room: room.data, uid: auth.uid, displayName, text: input.data.text });
  res.status(201).json({ message: {
    id: String(message._id), room: message.room, uid: message.uid,
    displayName: message.displayName, text: message.text, createdAt: message.createdAt.toISOString(),
  } });
});

roomsRouter.post('/realtime/auth', async (req, res) => {
  const pusher = getPusher();
  if (!pusher) throw new ApiError(503, 'REALTIME_NOT_CONFIGURED', 'Pusher is not configured on this server.');
  const socketId = req.body?.socket_id;
  const channelName = req.body?.channel_name;
  if (typeof socketId !== 'string' || typeof channelName !== 'string') {
    throw new ApiError(400, 'INVALID_CHANNEL_AUTH', 'Pusher socket and channel identifiers are required.');
  }
  const match = /^private-room-(community-appeal|tactical)$/.exec(channelName);
  if (!match || !chatRoomSchema.safeParse(match[1]).success) {
    throw new ApiError(403, 'ROOM_FORBIDDEN', 'The requested channel is not an approved room.');
  }
  res.json(pusher.authorizeChannel(socketId, channelName));
});
