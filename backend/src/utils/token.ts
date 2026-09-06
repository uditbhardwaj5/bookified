import jwt from 'jsonwebtoken';

export interface TokenPayload {
  userId: string;
  email: string;
}

export const generateToken = (userId: string, email: string): string => {
  const secret = process.env.JWT_SECRET || 'bookified_jwt_secret_fallback';
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as any;

  return jwt.sign({ userId, email }, secret, { expiresIn });
};

export const verifyToken = (token: string): TokenPayload => {
  const secret = process.env.JWT_SECRET || 'bookified_jwt_secret_fallback';
  return jwt.verify(token, secret) as TokenPayload;
};
