import { generateId, generateApiKey } from './index';

describe('Utility Functions', () => {
  describe('generateId', () => {
    it('should generate a unique ID', () => {
      const id1 = generateId();
      const id2 = generateId();

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe('string');
      expect(id1.length).toBe(32); // 16 bytes = 32 hex characters
    });

    it('should generate valid hex string', () => {
      const id = generateId();
      const hexRegex = /^[0-9a-f]+$/i;
      
      expect(hexRegex.test(id)).toBe(true);
    });
  });

  describe('generateApiKey', () => {
    it('should generate a unique API key', () => {
      const key1 = generateApiKey();
      const key2 = generateApiKey();

      expect(key1).toBeDefined();
      expect(key2).toBeDefined();
      expect(key1).not.toBe(key2);
      expect(typeof key1).toBe('string');
    });

    it('should generate API key with expected format', () => {
      const apiKey = generateApiKey();
      
      // API key should start with 'sk_' prefix and be reasonably long
      expect(apiKey).toMatch(/^sk_/);
      expect(apiKey.length).toBeGreaterThan(20);
    });
  });
});
