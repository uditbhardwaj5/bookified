import { Schema, model, Document, Types } from 'mongoose';

export interface IBookSegment extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  bookId: Types.ObjectId;
  content: string;
  segmentIndex: number;
  pageNumber?: number;
  wordCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const BookSegmentSchema = new Schema<IBookSegment>(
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
    content: {
      type: String,
      required: true,
    },
    segmentIndex: {
      type: Number,
      required: true,
      index: true,
    },
    pageNumber: {
      type: Number,
      index: true,
    },
    wordCount: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

BookSegmentSchema.index({ bookId: 1, segmentIndex: 1 }, { unique: true });
BookSegmentSchema.index({ bookId: 1, pageNumber: 1 });
BookSegmentSchema.index({ bookId: 1, content: 'text' });

const BookSegment = model<IBookSegment>('BookSegment', BookSegmentSchema);

export default BookSegment;
