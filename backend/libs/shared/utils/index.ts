import { randomBytes } from 'crypto';

// bcrypt 타입 선언
declare const bcrypt: any;

// Utility functions
export const generateId = (): string => {
  return randomBytes(16).toString('hex');
};

export const generateApiKey = (): string => {
  return `sk_${randomBytes(32).toString('hex')}`;
};

export const sanitizeEmail = (email: string): string => {
  return email.toLowerCase().trim();
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const hashPassword = async (password: string): Promise<string> => {
  const bcrypt = require('bcrypt');
  return bcrypt.hash(password, 12);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  const bcrypt = require('bcrypt');
  return bcrypt.compare(password, hash);
};

export const calculatePagination = (page: number, limit: number, total: number) => {
  const totalPages = Math.ceil(total / limit);
  const skip = (page - 1) * limit;
  
  return {
    skip,
    take: limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};

// Request utilities
export * from './request.utils';