import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import User from '../models/user.model';
import Book from '../models/book.model';
import BookSegment from '../models/book-segment.model';
import VoiceSession from '../models/voice-session.model';
import Payment from '../models/payment.model';
import { PLANS, getCurrentBillingPeriodStart } from '../config/constants';

/**
 * Get list of all users along with their subscription plan and uploaded books
 */
export const getAllUsers = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await User.find().sort({ createdAt: -1 }).select('-password').lean();

    // Fetch all books grouped by userId
    const allBooks = await Book.find().sort({ createdAt: -1 }).lean();

    const booksByUserId: Record<string, any[]> = {};
    for (const book of allBooks) {
      const uId = book.userId.toString();
      if (!booksByUserId[uId]) {
        booksByUserId[uId] = [];
      }
      booksByUserId[uId].push({
        id: book._id.toString(),
        title: book.title,
        author: book.author,
        slug: book.slug,
        fileURL: book.fileURL,
        coverURL: book.coverURL || '',
        fileSize: book.fileSize,
        totalSegments: book.totalSegments,
        createdAt: book.createdAt,
      });
    }

    const formattedUsers = users.map((user) => {
      const uId = user._id.toString();
      return {
        id: uId,
        name: user.name,
        email: user.email,
        avatar: user.avatar || '',
        role: user.role || 'user',
        plan: user.plan || PLANS.FREE,
        subscriptionStatus: user.subscriptionStatus || 'active',
        billingPeriodStart: user.billingPeriodStart,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        books: booksByUserId[uId] || [],
        booksCount: (booksByUserId[uId] || []).length,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        users: formattedUsers,
        totalUsers: formattedUsers.length,
        totalAdmins: formattedUsers.filter((u) => u.role === 'admin').length,
        totalBooks: allBooks.length,
      },
    });
  } catch (error: any) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch users',
    });
  }
};

/**
 * Create a new admin or user
 */
export const createAdminUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, password, role = 'admin', plan = PLANS.PRO } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({
        success: false,
        error: 'Please provide name, email, and password',
      });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long',
      });
      return;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      res.status(400).json({
        success: false,
        error: 'An account with this email address already exists',
      });
      return;
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role === 'admin' ? 'admin' : 'user',
      plan: Object.values(PLANS).includes(plan) ? plan : PLANS.PRO,
      subscriptionStatus: 'active',
      billingPeriodStart: getCurrentBillingPeriodStart(),
    });

    res.status(201).json({
      success: true,
      message: `Administrator "${user.name}" created successfully`,
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role,
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error: any) {
    console.error('Create admin user error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create administrator account',
    });
  }
};

/**
 * Update user role (promote to admin or demote to user)
 */
export const updateUserRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id: targetUserId } = req.params;
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      res.status(400).json({
        success: false,
        error: 'Role must be either "user" or "admin"',
      });
      return;
    }

    // Prevent demoting own account
    if (targetUserId === req.userId && role !== 'admin') {
      res.status(400).json({
        success: false,
        error: 'Cannot remove administrator privileges from your own account',
      });
      return;
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    user.role = role;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User "${user.name}" role updated to ${role}`,
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          plan: user.plan,
        },
      },
    });
  } catch (error: any) {
    console.error('Update user role error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to update user role',
    });
  }
};

/**
 * Delete a user and cascade delete all their uploaded books, segments, sessions, and payments
 */
export const deleteUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id: targetUserId } = req.params;

    // Prevent deleting own account
    if (targetUserId === req.userId) {
      res.status(400).json({
        success: false,
        error: 'Cannot delete your own administrator account',
      });
      return;
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    // Find all books owned by the user
    const userBooks = await Book.find({ userId: targetUserId });
    const bookIds = userBooks.map((b) => b._id);

    // 1. Delete all book segments
    if (bookIds.length > 0) {
      await BookSegment.deleteMany({ bookId: { $in: bookIds } });
    }

    // 2. Delete all books
    await Book.deleteMany({ userId: targetUserId });

    // 3. Delete all voice sessions
    await VoiceSession.deleteMany({ userId: targetUserId });

    // 4. Delete all payment records
    await Payment.deleteMany({ userId: targetUserId });

    // 5. Delete the user document
    await User.findByIdAndDelete(targetUserId);

    res.status(200).json({
      success: true,
      message: `User "${user.name}" and all associated data (${userBooks.length} books) were deleted successfully`,
      data: {
        deletedUserId: targetUserId,
        deletedBooksCount: userBooks.length,
      },
    });
  } catch (error: any) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to delete user',
    });
  }
};
