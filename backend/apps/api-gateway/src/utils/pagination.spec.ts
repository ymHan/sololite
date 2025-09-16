import { normLimit, normOffsetFromString } from '@libs/common/utils';

describe('pagination utils', () => {
  describe('normOffsetFromString', () => {
    it('falls back to defaults when the input is missing or invalid', () => {
      expect(normOffsetFromString()).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
      expect(normOffsetFromString('abc')).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
      expect(normOffsetFromString('')).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
    });

    it('normalizes valid numeric values', () => {
      expect(normOffsetFromString('3')).toEqual({ page: 3, pageSize: 20, skip: 40, take: 20 });
      expect(normOffsetFromString('0')).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
    });
  });

  describe('normLimit', () => {
    it('falls back to defaults when the input is missing or invalid', () => {
      expect(normLimit()).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
      expect(normLimit('abc')).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
      expect(normLimit('')).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
    });

    it('normalizes page size boundaries', () => {
      expect(normLimit('5')).toEqual({ page: 1, pageSize: 5, skip: 0, take: 5 });
      expect(normLimit('0')).toEqual({ page: 1, pageSize: 1, skip: 0, take: 1 });
      expect(normLimit('500')).toEqual({ page: 1, pageSize: 100, skip: 0, take: 100 });
    });
  });
});
