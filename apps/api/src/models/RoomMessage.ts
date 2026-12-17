import mongoose from 'mongoose';
import type { Types } from 'mongoose';
import { chatRoomSchema } from '@appeal-hub/contracts';
import type { ChatRoom } from '@appeal-hub/contracts';

interface RoomMessageRecord {
  _id: Types.ObjectId;
  room: ChatRoom;
  uid: string;
  displayName: string;
  text: string;
  createdAt: Date;
}

const roomMessageSchema = new mongoose.Schema<RoomMessageRecord>(
  {
    room: { type: String, enum: chatRoomSchema.options, required: true, index: true },
    uid: { type: String, required: true, index: true },
    displayName: { type: String, required: true, trim: true, maxlength: 120 },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

roomMessageSchema.index({ room: 1, createdAt: -1 });

export const RoomMessageModel = mongoose.models.RoomMessage ?? mongoose.model<RoomMessageRecord>('RoomMessage', roomMessageSchema);
