import { Schema, model, Document, Types } from 'mongoose';

export interface IBook extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  slug: string;
  author: string;
  persona?: string;
  fileURL: string;
  fileBlobKey?: string;
  coverURL?: string;
  coverBlobKey?: string;
  fileSize: number;
  totalSegments: number;
  createdAt: Date;
  updatedAt: Date;
}

const BookSchema = new Schema<IBook>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true,
    },
    persona: {
      type: String,
      default: 'rachel',
    },
    fileURL: {
      type: String,
      required: true,
    },
    fileBlobKey: {
      type: String,
      default: '',
    },
    coverURL: {
      type: String,
      default: '',
    },
    coverBlobKey: {
      type: String,
      default: '',
    },
    fileSize: {
      type: Number,
      required: true,
    },
    totalSegments: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Index title and author for fast searching
BookSchema.index({ title: 'text', author: 'text' });

const Book = model<IBook>('Book', BookSchema);

export default Book;
