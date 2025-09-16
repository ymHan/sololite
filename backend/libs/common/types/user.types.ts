export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  PARTNER = 'partner',
  GUEST = 'guest',
}

export interface User {
  id: string;
  email: string;
  roles: UserRole[];
  partnerId?: string;
  iat?: number;
  exp?: number;
}

export type UserPayload = User;
