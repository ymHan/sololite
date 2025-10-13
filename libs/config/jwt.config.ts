import { registerAs } from '@nestjs/config';

export const jwtConfig = registerAs('jwt', () => ({
  secret: process.env['JWT_SECRET'],
  expiresIn: process.env['JWT_EXPIRES_IN'],
  refreshExpiresIn: process.env['JWT_REFRESH_EXPIRES_IN'],
  algorithm: 'HS256' as const,
}));
