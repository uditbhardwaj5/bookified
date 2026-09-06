import { Schema, model, Document, Types } from 'mongoose';

export interface IMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
}

export interface IVoiceSession extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  bookId: Types.ObjectId;
  startedAt: Date;
  endedAt?: Date;
  durationSeconds: number;
  billingPeriodStart: Date;
  messages: IMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const VoiceSessionSchema = new Schema<IVoiceSession>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bookId: {
      type: Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
      index: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endedAt: {
      type: Date,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      required: true,
    },
    billingPeriodStart: {
      type: Date,
      required: true,
      index: true,
    },
    messages: [
      {
        role: { type: String, required: true },
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

VoiceSessionSchema.index({ userId: 1, billingPeriodStart: 1 });
VoiceSessionSchema.index({ userId: 1, bookId: 1 });

const VoiceSession = model<IVoiceSession>('VoiceSession', VoiceSessionSchema);

export default VoiceSession;
