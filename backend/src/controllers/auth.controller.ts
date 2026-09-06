import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import User from '../models/user.model';
import Book from '../models/book.model';
import VoiceSession from '../models/voice-session.model';
import { generateToken } from '../utils/token';
import { PLAN_LIMITS, getCurrentBillingPeriodStart, PLANS } from '../config/constants';

export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, password } = req.body;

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
      role: 'user',
      plan: PLANS.FREE,
      subscriptionStatus: 'active',
      billingPeriodStart: getCurrentBillingPeriodStart(),
    });

    const token = generateToken(user._id.toString(), user.email);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role || 'user',
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
        },
        token,
      },
    });
  } catch (error: any) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to register account',
    });
  }
};

export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: 'Please provide both email/username and password',
      });
      return;
    }

    const identifier = email.trim().toLowerCase();

    // Allow login by email OR name (case-insensitive)
    const user = await User.findOne({
      $or: [
        { email: identifier },
        { name: { $regex: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
      ],
    }).select('+password');

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid credentials. User not found.',
      });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        error: 'Invalid credentials. Incorrect password.',
      });
      return;
    }

    const token = generateToken(user._id.toString(), user.email);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role || 'user',
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
        },
        token,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to log in',
    });
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const userId = user._id.toString();

    const plan = user.plan || PLANS.FREE;
    const limits = PLAN_LIMITS[plan];
    const billingPeriodStart = user.billingPeriodStart || getCurrentBillingPeriodStart();

    // Get current usage
    const bookCount = await Book.countDocuments({ userId });
    const sessionCount = await VoiceSession.countDocuments({
      userId,
      billingPeriodStart: { $gte: billingPeriodStart },
    });

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: userId,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role || 'user',
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
          createdAt: user.createdAt,
        },
        subscription: {
          plan,
          limits,
          usage: {
            booksCount: bookCount,
            sessionsThisMonth: sessionCount,
            booksRemaining: Math.max(0, limits.maxBooks - bookCount),
            sessionsRemaining: limits.maxSessionsPerMonth === Infinity ? Infinity : Math.max(0, limits.maxSessionsPerMonth - sessionCount),
          },
        },
      },
    });
  } catch (error: any) {
    console.error('GetMe error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch user profile',
    });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const { name, avatar, currentPassword, newPassword } = req.body;

    if (name) {
      user.name = name.trim();
    }

    if (avatar !== undefined) {
      user.avatar = avatar;
    }

    if (newPassword) {
      if (!currentPassword) {
        res.status(400).json({
          success: false,
          error: 'Current password is required to set a new password',
        });
        return;
      }

      const userWithPassword = await User.findById(user._id).select('+password');
      const isMatch = await userWithPassword?.comparePassword(currentPassword);
      if (!isMatch) {
        res.status(400).json({
          success: false,
          error: 'Current password is incorrect',
        });
        return;
      }

      if (newPassword.length < 6) {
        res.status(400).json({
          success: false,
          error: 'New password must be at least 6 characters long',
        });
        return;
      }

      user.password = newPassword;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role || 'user',
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
        },
      },
    });
  } catch (error: any) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to update profile',
    });
  }
};
