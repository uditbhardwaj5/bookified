import { Schema, model, Document, Types } from 'mongoose';
import { PlanType, PLANS } from '../config/constants';

export interface IPayment extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  orderId: string;
  paymentId?: string;
  signature?: string;
  plan: PlanType;
  amount: number;
  currency: string;
  status: 'created' | 'paid' | 'failed';
  receipt: string;
  notes?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    paymentId: {
      type: String,
      sparse: true,
      index: true,
    },
    signature: {
      type: String,
    },
    plan: {
      type: String,
      enum: Object.values(PLANS),
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    status: {
      type: String,
      enum: ['created', 'paid', 'failed'],
      default: 'created',
      index: true,
    },
    receipt: {
      type: String,
      required: true,
    },
    notes: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

const Payment = model<IPayment>('Payment', PaymentSchema);

export default Payment;
