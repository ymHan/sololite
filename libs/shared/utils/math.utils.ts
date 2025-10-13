/**
 * 수학 연산 유틸리티 함수들
 * 
 * 수학 계산, 통계, 랜덤 값 생성 등을 위한 공통 유틸리티 함수들을 제공합니다.
 * 
 * @file math.utils.ts
 */

/**
 * 값을 지정된 범위로 제한합니다.
 * 
 * @param value 제한할 값
 * @param min 최소값
 * @param max 최대값
 * @returns 제한된 값
 * 
 * @example
 * ```typescript
 * const clamped = clamp(15, 0, 10);
 * // 10
 * ```
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * 값을 지정된 범위로 선형 보간합니다.
 * 
 * @param value 보간할 값
 * @param min 최소값
 * @param max 최대값
 * @returns 보간된 값
 * 
 * @example
 * ```typescript
 * const interpolated = lerp(0.5, 0, 100);
 * // 50
 * ```
 */
export function lerp(value: number, min: number, max: number): number {
  return min + (max - min) * value;
}

/**
 * 값을 0-1 범위로 정규화합니다.
 * 
 * @param value 정규화할 값
 * @param min 최소값
 * @param max 최대값
 * @returns 정규화된 값 (0-1)
 * 
 * @example
 * ```typescript
 * const normalized = normalize(50, 0, 100);
 * // 0.5
 * ```
 */
export function normalize(value: number, min: number, max: number): number {
  return (value - min) / (max - min);
}

/**
 * 값을 반올림합니다.
 * 
 * @param value 반올림할 값
 * @param decimals 소수점 자릿수 (기본값: 0)
 * @returns 반올림된 값
 * 
 * @example
 * ```typescript
 * const rounded = round(3.14159, 2);
 * // 3.14
 * ```
 */
export function round(value: number, decimals: number = 0): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * 값을 올림합니다.
 * 
 * @param value 올림할 값
 * @returns 올림된 값
 * 
 * @example
 * ```typescript
 * const ceiled = ceil(3.1);
 * // 4
 * ```
 */
export function ceil(value: number): number {
  return Math.ceil(value);
}

/**
 * 값을 내림합니다.
 * 
 * @param value 내림할 값
 * @returns 내림된 값
 * 
 * @example
 * ```typescript
 * const floored = floor(3.9);
 * // 3
 * ```
 */
export function floor(value: number): number {
  return Math.floor(value);
}

/**
 * 값의 절댓값을 반환합니다.
 * 
 * @param value 절댓값을 구할 값
 * @returns 절댓값
 * 
 * @example
 * ```typescript
 * const absolute = abs(-5);
 * // 5
 * ```
 */
export function abs(value: number): number {
  return Math.abs(value);
}

/**
 * 두 값 중 큰 값을 반환합니다.
 * 
 * @param a 첫 번째 값
 * @param b 두 번째 값
 * @returns 큰 값
 * 
 * @example
 * ```typescript
 * const maximum = max(5, 10);
 * // 10
 * ```
 */
export function max(a: number, b: number): number {
  return Math.max(a, b);
}

/**
 * 두 값 중 작은 값을 반환합니다.
 * 
 * @param a 첫 번째 값
 * @param b 두 번째 값
 * @returns 작은 값
 * 
 * @example
 * ```typescript
 * const minimum = min(5, 10);
 * // 5
 * ```
 */
export function min(a: number, b: number): number {
  return Math.min(a, b);
}

/**
 * 여러 값 중 최대값을 반환합니다.
 * 
 * @param values 값들
 * @returns 최대값
 * 
 * @example
 * ```typescript
 * const maximum = maxOf(1, 5, 3, 9, 2);
 * // 9
 * ```
 */
export function maxOf(...values: number[]): number {
  return Math.max(...values);
}

/**
 * 여러 값 중 최소값을 반환합니다.
 * 
 * @param values 값들
 * @returns 최소값
 * 
 * @example
 * ```typescript
 * const minimum = minOf(1, 5, 3, 9, 2);
 * // 1
 * ```
 */
export function minOf(...values: number[]): number {
  return Math.min(...values);
}

/**
 * 값의 제곱을 반환합니다.
 * 
 * @param value 제곱할 값
 * @returns 제곱값
 * 
 * @example
 * ```typescript
 * const squared = square(5);
 * // 25
 * ```
 */
export function square(value: number): number {
  return value * value;
}

/**
 * 값의 제곱근을 반환합니다.
 * 
 * @param value 제곱근을 구할 값
 * @returns 제곱근
 * 
 * @example
 * ```typescript
 * const sqrt = sqrt(25);
 * // 5
 * ```
 */
export function sqrt(value: number): number {
  return Math.sqrt(value);
}

/**
 * 값을 지정된 거듭제곱으로 계산합니다.
 * 
 * @param base 밑
 * @param exponent 지수
 * @returns 거듭제곱값
 * 
 * @example
 * ```typescript
 * const powered = power(2, 3);
 * // 8
 * ```
 */
export function power(base: number, exponent: number): number {
  return Math.pow(base, exponent);
}

/**
 * 값이 짝수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 짝수인지 여부
 * 
 * @example
 * ```typescript
 * const isEven = isEven(4);
 * // true
 * ```
 */
export function isEven(value: number): boolean {
  return value % 2 === 0;
}

/**
 * 값이 홀수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 홀수인지 여부
 * 
 * @example
 * ```typescript
 * const isOdd = isOdd(3);
 * // true
 * ```
 */
export function isOdd(value: number): boolean {
  return value % 2 !== 0;
}

/**
 * 값이 정수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 정수인지 여부
 * 
 * @example
 * ```typescript
 * const isInteger = isInteger(5.0);
 * // true
 * ```
 */
export function isInteger(value: number): boolean {
  return Number.isInteger(value);
}

/**
 * 값이 양수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 양수인지 여부
 * 
 * @example
 * ```typescript
 * const isPositive = isPositive(5);
 * // true
 * ```
 */
export function isPositive(value: number): boolean {
  return value > 0;
}

/**
 * 값이 음수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 음수인지 여부
 * 
 * @example
 * ```typescript
 * const isNegative = isNegative(-5);
 * // true
 * ```
 */
export function isNegative(value: number): boolean {
  return value < 0;
}

/**
 * 값이 0인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 0인지 여부
 * 
 * @example
 * ```typescript
 * const isZero = isZero(0);
 * // true
 * ```
 */
export function isZero(value: number): boolean {
  return value === 0;
}

/**
 * 값이 유한수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 유한수인지 여부
 * 
 * @example
 * ```typescript
 * const isFinite = isFinite(5);
 * // true
 * ```
 */
export function isFinite(value: number): boolean {
  return Number.isFinite(value);
}

/**
 * 값이 NaN인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns NaN인지 여부
 * 
 * @example
 * ```typescript
 * const isNaN = isNaN(NaN);
 * // true
 * ```
 */
export function isNaN(value: number): boolean {
  return Number.isNaN(value);
}

/**
 * 0과 1 사이의 랜덤 값을 생성합니다.
 * 
 * @returns 랜덤 값 (0-1)
 * 
 * @example
 * ```typescript
 * const random = random();
 * // 0.123456789
 * ```
 */
export function random(): number {
  return Math.random();
}

/**
 * 지정된 범위의 랜덤 정수를 생성합니다.
 * 
 * @param min 최소값 (포함)
 * @param max 최대값 (포함)
 * @returns 랜덤 정수
 * 
 * @example
 * ```typescript
 * const randomInt = randomInt(1, 10);
 * // 1-10 사이의 랜덤 정수
 * ```
 */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 지정된 범위의 랜덤 실수를 생성합니다.
 * 
 * @param min 최소값
 * @param max 최대값
 * @returns 랜덤 실수
 * 
 * @example
 * ```typescript
 * const randomFloat = randomFloat(1.0, 10.0);
 * // 1.0-10.0 사이의 랜덤 실수
 * ```
 */
export function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/**
 * 배열에서 랜덤 요소를 선택합니다.
 * 
 * @param array 선택할 배열
 * @returns 랜덤 요소
 * 
 * @example
 * ```typescript
 * const randomItem = randomChoice([1, 2, 3, 4, 5]);
 * // 배열의 랜덤 요소
 * ```
 */
export function randomChoice<T>(array: T[]): T | undefined {
  if (array.length === 0) return undefined;
  return array[Math.floor(Math.random() * array.length)];
}

/**
 * 배열을 랜덤하게 섞습니다.
 * 
 * @param array 섞을 배열
 * @returns 섞인 배열
 * 
 * @example
 * ```typescript
 * const shuffled = shuffle([1, 2, 3, 4, 5]);
 * // [3, 1, 5, 2, 4] (랜덤)
 * ```
 */
export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * 배열의 합을 계산합니다.
 * 
 * @param numbers 숫자 배열
 * @returns 합계
 * 
 * @example
 * ```typescript
 * const sum = sum([1, 2, 3, 4, 5]);
 * // 15
 * ```
 */
export function sumNumbers(numbers: number[]): number {
  return numbers.reduce((acc, num) => acc + num, 0);
}

/**
 * 배열의 평균을 계산합니다.
 * 
 * @param numbers 숫자 배열
 * @returns 평균
 * 
 * @example
 * ```typescript
 * const average = average([1, 2, 3, 4, 5]);
 * // 3
 * ```
 */
export function averageNumbers(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  return sumNumbers(numbers) / numbers.length;
}

/**
 * 배열의 중간값을 계산합니다.
 * 
 * @param numbers 숫자 배열
 * @returns 중간값
 * 
 * @example
 * ```typescript
 * const median = median([1, 2, 3, 4, 5]);
 * // 3
 * ```
 */
export function medianNumbers(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  
  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  } else {
    return sorted[middle];
  }
}

/**
 * 배열의 최빈값을 계산합니다.
 * 
 * @param numbers 숫자 배열
 * @returns 최빈값
 * 
 * @example
 * ```typescript
 * const mode = mode([1, 2, 2, 3, 3, 3]);
 * // 3
 * ```
 */
export function modeNumbers(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  
  const frequency: { [key: number]: number } = {};
  let maxCount = 0;
  let mode = numbers[0];
  
  for (const num of numbers) {
    frequency[num] = (frequency[num] || 0) + 1;
    if (frequency[num] > maxCount) {
      maxCount = frequency[num];
      mode = num;
    }
  }
  
  return mode;
}

/**
 * 배열의 표준편차를 계산합니다.
 * 
 * @param numbers 숫자 배열
 * @returns 표준편차
 * 
 * @example
 * ```typescript
 * const stdDev = standardDeviation([1, 2, 3, 4, 5]);
 * // 1.4142135623730951
 * ```
 */
export function standardDeviationNumbers(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  
  const avg = averageNumbers(numbers);
  const squaredDiffs = numbers.map(num => square(num - avg));
  const variance = averageNumbers(squaredDiffs);
  
  return sqrt(variance);
}

/**
 * 배열의 분산을 계산합니다.
 * 
 * @param numbers 숫자 배열
 * @returns 분산
 * 
 * @example
 * ```typescript
 * const variance = variance([1, 2, 3, 4, 5]);
 * // 2
 * ```
 */
export function varianceNumbers(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  
  const avg = averageNumbers(numbers);
  const squaredDiffs = numbers.map(num => square(num - avg));
  
  return averageNumbers(squaredDiffs);
}

/**
 * 두 점 간의 거리를 계산합니다.
 * 
 * @param x1 첫 번째 점의 x 좌표
 * @param y1 첫 번째 점의 y 좌표
 * @param x2 두 번째 점의 x 좌표
 * @param y2 두 번째 점의 y 좌표
 * @returns 거리
 * 
 * @example
 * ```typescript
 * const distance = distance(0, 0, 3, 4);
 * // 5
 * ```
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return sqrt(square(x2 - x1) + square(y2 - y1));
}

/**
 * 두 점 간의 맨하탄 거리를 계산합니다.
 * 
 * @param x1 첫 번째 점의 x 좌표
 * @param y1 첫 번째 점의 y 좌표
 * @param x2 두 번째 점의 x 좌표
 * @param y2 두 번째 점의 y 좌표
 * @returns 맨하탄 거리
 * 
 * @example
 * ```typescript
 * const manhattanDistance = manhattanDistance(0, 0, 3, 4);
 * // 7
 * ```
 */
export function manhattanDistance(x1: number, y1: number, x2: number, y2: number): number {
  return abs(x2 - x1) + abs(y2 - y1);
}

/**
 * 값이 지정된 범위 내에 있는지 확인합니다.
 * 
 * @param value 확인할 값
 * @param min 최소값
 * @param max 최대값
 * @returns 범위 내에 있는지 여부
 * 
 * @example
 * ```typescript
 * const inRange = inRange(5, 0, 10);
 * // true
 * ```
 */
export function inRange(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/**
 * 값을 지정된 범위에서 다른 범위로 매핑합니다.
 * 
 * @param value 매핑할 값
 * @param inMin 입력 범위 최소값
 * @param inMax 입력 범위 최대값
 * @param outMin 출력 범위 최소값
 * @param outMax 출력 범위 최대값
 * @returns 매핑된 값
 * 
 * @example
 * ```typescript
 * const mapped = map(50, 0, 100, 0, 1);
 * // 0.5
 * ```
 */
export function map(value: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
}
