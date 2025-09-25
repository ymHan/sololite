import bcrypt from 'bcrypt';
import { hashPassword, verifyPassword, generateRandomPassword, validatePasswordStrength } from './password.utils';

// Mock bcrypt
jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('Password Utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('hashPassword', () => {
    it('should hash password successfully', async () => {
      const password = 'testPassword123';
      const hashedPassword = '$2b$12$hashedpassword';
      
      (bcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);

      const result = await hashPassword(password);

      expect(result).toBe(hashedPassword);
      expect(bcrypt.hash).toHaveBeenCalledWith(password, 12);
    });

    it('should handle empty password', async () => {
      const password = '';
      const hashedPassword = '$2b$12$hashedpassword';
      
      (bcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);

      const result = await hashPassword(password);

      expect(result).toBe(hashedPassword);
      expect(bcrypt.hash).toHaveBeenCalledWith(password, 12);
    });

    it('should handle bcrypt errors', async () => {
      const password = 'testPassword123';
      
      (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Bcrypt error'));

      await expect(hashPassword(password)).rejects.toThrow('Bcrypt error');
    });
  });

  describe('verifyPassword', () => {
    it('should verify password successfully', async () => {
      const password = 'testPassword123';
      const hashedPassword = '$2b$12$hashedpassword';
      
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await verifyPassword(password, hashedPassword);

      expect(result).toBe(true);
      expect(bcrypt.compare).toHaveBeenCalledWith(password, hashedPassword);
    });

    it('should return false for incorrect password', async () => {
      const password = 'wrongPassword';
      const hashedPassword = '$2b$12$hashedpassword';
      
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await verifyPassword(password, hashedPassword);

      expect(result).toBe(false);
      expect(bcrypt.compare).toHaveBeenCalledWith(password, hashedPassword);
    });

    it('should handle bcrypt errors', async () => {
      const password = 'testPassword123';
      const hashedPassword = '$2b$12$hashedpassword';
      
      (bcrypt.compare as jest.Mock).mockRejectedValue(new Error('Bcrypt error'));

      await expect(verifyPassword(password, hashedPassword)).rejects.toThrow('Bcrypt error');
    });
  });

  describe('generateRandomPassword', () => {
    it('should generate password with default length', () => {
      const password = generateRandomPassword();

      expect(password).toBeDefined();
      expect(typeof password).toBe('string');
      expect(password.length).toBe(12);
    });

    it('should generate password with custom length', () => {
      const length = 16;
      const password = generateRandomPassword(length);

      expect(password).toBeDefined();
      expect(typeof password).toBe('string');
      expect(password.length).toBe(length);
    });

    it('should generate different passwords', () => {
      const password1 = generateRandomPassword();
      const password2 = generateRandomPassword();

      expect(password1).not.toBe(password2);
    });

    it('should generate password with only alphanumeric characters', () => {
      const password = generateRandomPassword();
      const alphanumericRegex = /^[a-zA-Z0-9]+$/;

      expect(password).toMatch(alphanumericRegex);
    });

    it('should handle zero length', () => {
      const password = generateRandomPassword(0);

      expect(password).toBe('');
    });

    it('should handle negative length', () => {
      const password = generateRandomPassword(-5);

      expect(password).toBe('');
    });
  });

  describe('validatePasswordStrength', () => {
    it('should validate strong password', () => {
      const password = 'StrongPassword123!';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(true);
      expect(result.score).toBeGreaterThan(3);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate weak password', () => {
      const password = 'weak';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.score).toBeLessThan(3);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should detect password too short', () => {
      const password = '123';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters long');
    });

    it('should detect missing uppercase letter', () => {
      const password = 'password123';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });

    it('should detect missing lowercase letter', () => {
      const password = 'PASSWORD123';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });

    it('should detect missing number', () => {
      const password = 'Password';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should detect missing special character', () => {
      const password = 'Password123';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one special character');
    });

    it('should handle empty password', () => {
      const password = '';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters long');
    });

    it('should handle password with spaces', () => {
      const password = 'Password 123!';
      const result = validatePasswordStrength(password);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password cannot contain spaces');
    });

    it('should calculate score correctly', () => {
      const weakPassword = 'weak';
      const mediumPassword = 'Password123';
      const strongPassword = 'StrongPassword123!';

      const weakResult = validatePasswordStrength(weakPassword);
      const mediumResult = validatePasswordStrength(mediumPassword);
      const strongResult = validatePasswordStrength(strongPassword);

      expect(weakResult.score).toBeLessThan(mediumResult.score);
      expect(mediumResult.score).toBeLessThan(strongResult.score);
    });
  });

  describe('Error Handling', () => {
    it('should handle null password in hashPassword', async () => {
      (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Invalid input'));

      await expect(hashPassword(null as any)).rejects.toThrow('Invalid input');
    });

    it('should handle null password in verifyPassword', async () => {
      (bcrypt.compare as jest.Mock).mockRejectedValue(new Error('Invalid input'));

      await expect(verifyPassword(null as any, 'hash')).rejects.toThrow('Invalid input');
    });

    it('should handle null hash in verifyPassword', async () => {
      (bcrypt.compare as jest.Mock).mockRejectedValue(new Error('Invalid input'));

      await expect(verifyPassword('password', null as any)).rejects.toThrow('Invalid input');
    });
  });

  describe('Performance', () => {
    it('should hash password within reasonable time', async () => {
      const password = 'testPassword123';
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$hashedpassword');

      const start = Date.now();
      await hashPassword(password);
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should verify password within reasonable time', async () => {
      const password = 'testPassword123';
      const hashedPassword = '$2b$12$hashedpassword';
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const start = Date.now();
      await verifyPassword(password, hashedPassword);
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should generate multiple passwords efficiently', () => {
      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        generateRandomPassword();
      }
      
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
