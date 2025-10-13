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

// API Key 보안 유틸리티 export
export { ApiKeyUtils } from './api-key.utils';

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

// Export all utility modules
export * from './request.utils';
export * from './password.utils';
export * from './string.utils';
export * from './validation.utils';

// Export with namespace to avoid conflicts
export * as DateUtils from './date.utils';
export * as MathUtils from './math.utils';
export * as ArrayUtils from './array.utils';