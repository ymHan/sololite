/**
 * 날짜 및 시간 유틸리티 함수들
 * 
 * 날짜/시간 관련 공통 작업을 위한 유틸리티 함수들을 제공합니다.
 * ISO 8601 형식, 타임존 처리, 날짜 계산 등을 지원합니다.
 * 
 * @file date.utils.ts
 */

/**
 * 현재 시간을 ISO 8601 형식으로 반환합니다.
 * 
 * @returns ISO 8601 형식의 현재 시간 문자열
 * 
 * @example
 * ```typescript
 * const now = getCurrentISOString();
 * // "2024-01-15T10:30:45.123Z"
 * ```
 */
export function getCurrentISOString(): string {
  return new Date().toISOString();
}

/**
 * 현재 시간을 Unix 타임스탬프(밀리초)로 반환합니다.
 * 
 * @returns Unix 타임스탬프 (밀리초)
 * 
 * @example
 * ```typescript
 * const timestamp = getCurrentTimestamp();
 * // 1705312245123
 * ```
 */
export function getCurrentTimestamp(): number {
  return Date.now();
}

/**
 * 날짜를 ISO 8601 형식으로 변환합니다.
 * 
 * @param date 변환할 날짜
 * @returns ISO 8601 형식의 날짜 문자열
 * 
 * @example
 * ```typescript
 * const isoString = toISOString(new Date());
 * // "2024-01-15T10:30:45.123Z"
 * ```
 */
export function toISOString(date: Date): string {
  return date.toISOString();
}

/**
 * Unix 타임스탬프를 Date 객체로 변환합니다.
 * 
 * @param timestamp Unix 타임스탬프 (밀리초)
 * @returns Date 객체
 * 
 * @example
 * ```typescript
 * const date = fromTimestamp(1705312245123);
 * // Date object
 * ```
 */
export function fromTimestamp(timestamp: number): Date {
  return new Date(timestamp);
}

/**
 * 날짜에 지정된 일수를 더합니다.
 * 
 * @param date 기준 날짜
 * @param days 더할 일수 (음수 가능)
 * @returns 새로운 Date 객체
 * 
 * @example
 * ```typescript
 * const tomorrow = addDays(new Date(), 1);
 * const yesterday = addDays(new Date(), -1);
 * ```
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * 날짜에 지정된 시간을 더합니다.
 * 
 * @param date 기준 날짜
 * @param hours 더할 시간 (음수 가능)
 * @returns 새로운 Date 객체
 * 
 * @example
 * ```typescript
 * const nextHour = addHours(new Date(), 1);
 * const prevHour = addHours(new Date(), -1);
 * ```
 */
export function addHours(date: Date, hours: number): Date {
  const result = new Date(date);
  result.setHours(result.getHours() + hours);
  return result;
}

/**
 * 날짜에 지정된 분을 더합니다.
 * 
 * @param date 기준 날짜
 * @param minutes 더할 분 (음수 가능)
 * @returns 새로운 Date 객체
 * 
 * @example
 * ```typescript
 * const nextMinute = addMinutes(new Date(), 1);
 * const prevMinute = addMinutes(new Date(), -1);
 * ```
 */
export function addMinutes(date: Date, minutes: number): Date {
  const result = new Date(date);
  result.setMinutes(result.getMinutes() + minutes);
  return result;
}

/**
 * 두 날짜 간의 일수 차이를 계산합니다.
 * 
 * @param date1 첫 번째 날짜
 * @param date2 두 번째 날짜
 * @returns 일수 차이 (date1 - date2)
 * 
 * @example
 * ```typescript
 * const diff = diffInDays(new Date('2024-01-15'), new Date('2024-01-10'));
 * // 5
 * ```
 */
export function diffInDays(date1: Date, date2: Date): number {
  const diffTime = date1.getTime() - date2.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * 두 날짜 간의 시간 차이를 계산합니다.
 * 
 * @param date1 첫 번째 날짜
 * @param date2 두 번째 날짜
 * @returns 시간 차이 (date1 - date2)
 * 
 * @example
 * ```typescript
 * const diff = diffInHours(new Date('2024-01-15T12:00:00'), new Date('2024-01-15T10:00:00'));
 * // 2
 * ```
 */
export function diffInHours(date1: Date, date2: Date): number {
  const diffTime = date1.getTime() - date2.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60));
}

/**
 * 날짜가 유효한지 확인합니다.
 * 
 * @param date 확인할 날짜
 * @returns 유효한 날짜인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidDate(new Date());
 * // true
 * 
 * const isInvalid = isValidDate(new Date('invalid'));
 * // false
 * ```
 */
export function isValidDate(date: Date): boolean {
  return date instanceof Date && !isNaN(date.getTime());
}

/**
 * 날짜를 지정된 형식으로 포맷합니다.
 * 
 * @param date 포맷할 날짜
 * @param format 포맷 문자열 (YYYY, MM, DD, HH, mm, ss 지원)
 * @returns 포맷된 날짜 문자열
 * 
 * @example
 * ```typescript
 * const formatted = formatDate(new Date(), 'YYYY-MM-DD HH:mm:ss');
 * // "2024-01-15 10:30:45"
 * ```
 */
export function formatDate(date: Date, format: string): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

/**
 * 날짜가 특정 범위 내에 있는지 확인합니다.
 * 
 * @param date 확인할 날짜
 * @param start 시작 날짜
 * @param end 종료 날짜
 * @returns 범위 내에 있는지 여부
 * 
 * @example
 * ```typescript
 * const isInRange = isDateInRange(
 *   new Date('2024-01-15'),
 *   new Date('2024-01-01'),
 *   new Date('2024-01-31')
 * );
 * // true
 * ```
 */
export function isDateInRange(date: Date, start: Date, end: Date): boolean {
  return date >= start && date <= end;
}

/**
 * 날짜가 오늘인지 확인합니다.
 * 
 * @param date 확인할 날짜
 * @returns 오늘인지 여부
 * 
 * @example
 * ```typescript
 * const isToday = isToday(new Date());
 * // true
 * ```
 */
export function isToday(date: Date): boolean {
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

/**
 * 날짜가 과거인지 확인합니다.
 * 
 * @param date 확인할 날짜
 * @returns 과거인지 여부
 * 
 * @example
 * ```typescript
 * const isPast = isPastDate(new Date('2023-01-01'));
 * // true
 * ```
 */
export function isPastDate(date: Date): boolean {
  return date < new Date();
}

/**
 * 날짜가 미래인지 확인합니다.
 * 
 * @param date 확인할 날짜
 * @returns 미래인지 여부
 * 
 * @example
 * ```typescript
 * const isFuture = isFutureDate(new Date('2025-01-01'));
 * // true
 * ```
 */
export function isFutureDate(date: Date): boolean {
  return date > new Date();
}
