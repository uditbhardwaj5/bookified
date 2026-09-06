import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import Book from '../models/book.model';
import BookSegment from '../models/book-segment.model';
import VoiceSession from '../models/voice-session.model';
import { generateSlug, escapeRegex } from '../utils/slug';
import { PLAN_LIMITS, PLANS, PlanType } from '../config/constants';
import mongoose from 'mongoose';

export const getAllBooks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const search = req.query.search as string | undefined;
    let query: any = {};

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query = {
        $or: [{ title: { $regex: regex } }, { author: { $regex: regex } }],
      };
    }

    const books = await Book.find(query).sort({ createdAt: -1 }).populate('userId', 'name email');

    res.status(200).json({
      success: true,
      data: books,
    });
  } catch (error: any) {
    console.error('Get all books error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch books',
    });
  }
};

export const getMyBooks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const books = await Book.find({ userId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: books,
    });
  } catch (error: any) {
    console.error('Get my books error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch your books',
    });
  }
};

export const checkBookExists = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const title = req.query.title as string;
    if (!title) {
      res.status(400).json({ success: false, error: 'Title query parameter is required' });
      return;
    }

    const slug = generateSlug(title);
    const existingBook = await Book.findOne({ slug });

    res.status(200).json({
      success: true,
      exists: !!existingBook,
      book: existingBook || null,
    });
  } catch (error: any) {
    console.error('Check book exists error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to check book existence',
    });
  }
};

export const getBookBySlug = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { slug } = req.params;
    const book = await Book.findOne({ slug }).populate('userId', 'name email');

    if (!book) {
      res.status(404).json({
        success: false,
        error: 'Book not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: book,
    });
  } catch (error: any) {
    console.error('Get book by slug error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch book details',
    });
  }
};

export const createBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const userId = user._id.toString();
    const { title, author, persona, fileURL, fileBlobKey, coverURL, coverBlobKey, fileSize } =
      req.body;

    if (!title || !author || !fileURL || fileSize === undefined) {
      res.status(400).json({
        success: false,
        error: 'Missing required book fields: title, author, fileURL, or fileSize',
      });
      return;
    }

    const slug = generateSlug(title);

    // Check if book already exists
    const existingBook = await Book.findOne({ slug });
    if (existingBook) {
      res.status(200).json({
        success: true,
        alreadyExists: true,
        data: existingBook,
      });
      return;
    }

    // Check plan limits
    const plan: PlanType = user.plan || PLANS.FREE;
    const limits = PLAN_LIMITS[plan];
    const userBookCount = await Book.countDocuments({ userId });

    if (userBookCount >= limits.maxBooks) {
      res.status(403).json({
        success: false,
        isBillingError: true,
        error: `You have reached the maximum number of books allowed for your ${plan} plan (${limits.maxBooks}). Please upgrade your plan to upload more books.`,
      });
      return;
    }

    const book = await Book.create({
      userId,
      title,
      slug,
      author,
      persona: persona || 'rachel',
      fileURL,
      fileBlobKey: fileBlobKey || '',
      coverURL: coverURL || '',
      coverBlobKey: coverBlobKey || '',
      fileSize,
      totalSegments: 0,
    });

    res.status(201).json({
      success: true,
      message: 'Book created successfully',
      data: book,
    });
  } catch (error: any) {
    console.error('Create book error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create book',
    });
  }
};

export const saveBookSegments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id: bookId } = req.params;
    const { segments } = req.body;

    if (!segments || !Array.isArray(segments) || segments.length === 0) {
      res.status(400).json({
        success: false,
        error: 'Segments array is required and cannot be empty',
      });
      return;
    }

    const book = await Book.findById(bookId);
    if (!book) {
      res.status(404).json({ success: false, error: 'Book not found' });
      return;
    }

    if (book.userId.toString() !== userId) {
      res.status(403).json({ success: false, error: 'Unauthorized to add segments to this book' });
      return;
    }

    const segmentsToInsert = segments.map(
      ({ text, content, segmentIndex, pageNumber, wordCount }: any) => ({
        userId,
        bookId,
        content: content || text,
        segmentIndex,
        pageNumber,
        wordCount,
      })
    );

    // Delete existing segments if re-uploading
    await BookSegment.deleteMany({ bookId });

    await BookSegment.insertMany(segmentsToInsert);
    book.totalSegments = segments.length;
    await book.save();

    res.status(201).json({
      success: true,
      message: `Successfully saved ${segments.length} segments`,
      data: { segmentsCreated: segments.length },
    });
  } catch (error: any) {
    console.error('Save segments error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to save book segments',
    });
  }
};

export const searchSegments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id: bookId } = req.params;
    const query = req.query.q as string;
    const limit = parseInt(req.query.limit as string, 10) || 5;

    if (!query || !query.trim()) {
      res.status(400).json({ success: false, error: 'Query parameter q is required' });
      return;
    }

    const bookObjectId = new mongoose.Types.ObjectId(bookId);

    // Try text search first
    let segments: any[] = [];
    try {
      segments = await BookSegment.find({
        bookId: bookObjectId,
        $text: { $search: query },
      })
        .select('_id bookId content segmentIndex pageNumber wordCount')
        .sort({ score: { $meta: 'textScore' } })
        .limit(limit)
        .lean();
    } catch {
      segments = [];
    }

    // Fallback: regex search
    if (segments.length === 0) {
      const keywords = query.split(/\s+/).filter((k) => k.length > 2);
      const pattern = keywords.map(escapeRegex).join('|');

      segments = await BookSegment.find({
        bookId: bookObjectId,
        content: { $regex: pattern || escapeRegex(query), $options: 'i' },
      })
        .select('_id bookId content segmentIndex pageNumber wordCount')
        .sort({ segmentIndex: 1 })
        .limit(limit)
        .lean();
    }

    res.status(200).json({
      success: true,
      data: segments,
    });
  } catch (error: any) {
    console.error('Search segments error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to search book segments',
    });
  }
};

export const deleteBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id: bookId } = req.params;

    const book = await Book.findById(bookId);
    if (!book) {
      res.status(404).json({ success: false, error: 'Book not found' });
      return;
    }

    if (book.userId.toString() !== userId) {
      res.status(403).json({ success: false, error: 'Unauthorized to delete this book' });
      return;
    }

    // Cascade delete segments and voice sessions
    await BookSegment.deleteMany({ bookId });
    await VoiceSession.deleteMany({ bookId });
    await Book.findByIdAndDelete(bookId);

    res.status(200).json({
      success: true,
      message: 'Book and associated data deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete book error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to delete book',
    });
  }
};
