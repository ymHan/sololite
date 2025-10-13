/**
 * 배열 처리 유틸리티 함수들
 * 
 * 배열 조작, 검색, 필터링, 정렬 등을 위한 공통 유틸리티 함수들을 제공합니다.
 * 
 * @file array.utils.ts
 */

/**
 * 배열이 비어있는지 확인합니다.
 * 
 * @param array 확인할 배열
 * @returns 비어있는지 여부
 * 
 * @example
 * ```typescript
 * const isEmpty = isEmptyArray([]);
 * // true
 * ```
 */
export function isEmptyArray<T>(array: T[]): boolean {
  return !array || array.length === 0;
}

/**
 * 배열이 비어있지 않은지 확인합니다.
 * 
 * @param array 확인할 배열
 * @returns 비어있지 않은지 여부
 * 
 * @example
 * ```typescript
 * const isNotEmpty = isNotEmptyArray([1, 2, 3]);
 * // true
 * ```
 */
export function isNotEmptyArray<T>(array: T[]): boolean {
  return array && array.length > 0;
}

/**
 * 배열의 첫 번째 요소를 반환합니다.
 * 
 * @param array 확인할 배열
 * @returns 첫 번째 요소 또는 undefined
 * 
 * @example
 * ```typescript
 * const first = first([1, 2, 3]);
 * // 1
 * ```
 */
export function first<T>(array: T[]): T | undefined {
  return array?.[0];
}

/**
 * 배열의 마지막 요소를 반환합니다.
 * 
 * @param array 확인할 배열
 * @returns 마지막 요소 또는 undefined
 * 
 * @example
 * ```typescript
 * const last = last([1, 2, 3]);
 * // 3
 * ```
 */
export function last<T>(array: T[]): T | undefined {
  return array?.[array.length - 1];
}

/**
 * 배열에서 중복 요소를 제거합니다.
 * 
 * @param array 중복을 제거할 배열
 * @returns 중복이 제거된 배열
 * 
 * @example
 * ```typescript
 * const unique = unique([1, 2, 2, 3, 3, 3]);
 * // [1, 2, 3]
 * ```
 */
export function unique<T>(array: T[]): T[] {
  return [...new Set(array)];
}

/**
 * 배열에서 중복 요소를 제거합니다 (객체 배열용).
 * 
 * @param array 중복을 제거할 배열
 * @param key 중복 판단 기준이 될 키
 * @returns 중복이 제거된 배열
 * 
 * @example
 * ```typescript
 * const unique = uniqueBy([{id: 1, name: 'A'}, {id: 2, name: 'B'}, {id: 1, name: 'C'}], 'id');
 * // [{id: 1, name: 'A'}, {id: 2, name: 'B'}]
 * ```
 */
export function uniqueBy<T>(array: T[], key: keyof T): T[] {
  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
}

/**
 * 배열을 지정된 크기로 청크로 나눕니다.
 * 
 * @param array 나눌 배열
 * @param size 청크 크기
 * @returns 청크 배열
 * 
 * @example
 * ```typescript
 * const chunks = chunk([1, 2, 3, 4, 5], 2);
 * // [[1, 2], [3, 4], [5]]
 * ```
 */
export function chunk<T>(array: T[], size: number): T[][] {
  if (size <= 0) return [];
  
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * 배열을 지정된 키로 그룹화합니다.
 * 
 * @param array 그룹화할 배열
 * @param key 그룹화 기준이 될 키
 * @returns 그룹화된 객체
 * 
 * @example
 * ```typescript
 * const grouped = groupBy([{type: 'A', value: 1}, {type: 'B', value: 2}, {type: 'A', value: 3}], 'type');
 * // {A: [{type: 'A', value: 1}, {type: 'A', value: 3}], B: [{type: 'B', value: 2}]}
 * ```
 */
export function groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const groupKey = String(item[key]);
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

/**
 * 배열을 지정된 키로 정렬합니다.
 * 
 * @param array 정렬할 배열
 * @param key 정렬 기준이 될 키
 * @param direction 정렬 방향 ('asc' | 'desc', 기본값: 'asc')
 * @returns 정렬된 배열
 * 
 * @example
 * ```typescript
 * const sorted = sortBy([{name: 'B'}, {name: 'A'}, {name: 'C'}], 'name');
 * // [{name: 'A'}, {name: 'B'}, {name: 'C'}]
 * ```
 */
export function sortBy<T>(array: T[], key: keyof T, direction: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    
    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}

/**
 * 배열에서 지정된 조건을 만족하는 요소를 찾습니다.
 * 
 * @param array 검색할 배열
 * @param predicate 검색 조건
 * @returns 찾은 요소 또는 undefined
 * 
 * @example
 * ```typescript
 * const found = find([1, 2, 3, 4, 5], x => x > 3);
 * // 4
 * ```
 */
export function find<T>(array: T[], predicate: (item: T, index: number) => boolean): T | undefined {
  return array.find(predicate);
}

/**
 * 배열에서 지정된 조건을 만족하는 요소의 인덱스를 찾습니다.
 * 
 * @param array 검색할 배열
 * @param predicate 검색 조건
 * @returns 찾은 인덱스 또는 -1
 * 
 * @example
 * ```typescript
 * const index = findIndex([1, 2, 3, 4, 5], x => x > 3);
 * // 3
 * ```
 */
export function findIndex<T>(array: T[], predicate: (item: T, index: number) => boolean): number {
  return array.findIndex(predicate);
}

/**
 * 배열에서 지정된 조건을 만족하는 모든 요소를 찾습니다.
 * 
 * @param array 검색할 배열
 * @param predicate 검색 조건
 * @returns 찾은 요소들의 배열
 * 
 * @example
 * ```typescript
 * const found = findAll([1, 2, 3, 4, 5], x => x > 3);
 * // [4, 5]
 * ```
 */
export function findAll<T>(array: T[], predicate: (item: T, index: number) => boolean): T[] {
  return array.filter(predicate);
}

/**
 * 배열에서 지정된 조건을 만족하는 요소가 있는지 확인합니다.
 * 
 * @param array 확인할 배열
 * @param predicate 확인 조건
 * @returns 조건을 만족하는 요소가 있는지 여부
 * 
 * @example
 * ```typescript
 * const has = has([1, 2, 3, 4, 5], x => x > 3);
 * // true
 * ```
 */
export function has<T>(array: T[], predicate: (item: T, index: number) => boolean): boolean {
  return array.some(predicate);
}

/**
 * 배열의 모든 요소가 지정된 조건을 만족하는지 확인합니다.
 * 
 * @param array 확인할 배열
 * @param predicate 확인 조건
 * @returns 모든 요소가 조건을 만족하는지 여부
 * 
 * @example
 * ```typescript
 * const all = all([1, 2, 3, 4, 5], x => x > 0);
 * // true
 * ```
 */
export function all<T>(array: T[], predicate: (item: T, index: number) => boolean): boolean {
  return array.every(predicate);
}

/**
 * 배열에서 지정된 요소를 제거합니다.
 * 
 * @param array 원본 배열
 * @param item 제거할 요소
 * @returns 요소가 제거된 배열
 * 
 * @example
 * ```typescript
 * const removed = remove([1, 2, 3, 4, 5], 3);
 * // [1, 2, 4, 5]
 * ```
 */
export function remove<T>(array: T[], item: T): T[] {
  return array.filter(x => x !== item);
}

/**
 * 배열에서 지정된 인덱스의 요소를 제거합니다.
 * 
 * @param array 원본 배열
 * @param index 제거할 인덱스
 * @returns 요소가 제거된 배열
 * 
 * @example
 * ```typescript
 * const removed = removeAt([1, 2, 3, 4, 5], 2);
 * // [1, 2, 4, 5]
 * ```
 */
export function removeAt<T>(array: T[], index: number): T[] {
  if (index < 0 || index >= array.length) return array;
  return array.filter((_, i) => i !== index);
}

/**
 * 배열에서 지정된 조건을 만족하는 요소를 제거합니다.
 * 
 * @param array 원본 배열
 * @param predicate 제거 조건
 * @returns 요소가 제거된 배열
 * 
 * @example
 * ```typescript
 * const removed = removeWhere([1, 2, 3, 4, 5], x => x > 3);
 * // [1, 2, 3]
 * ```
 */
export function removeWhere<T>(array: T[], predicate: (item: T, index: number) => boolean): T[] {
  return array.filter((item, index) => !predicate(item, index));
}

/**
 * 배열의 요소를 랜덤하게 섞습니다.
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
export function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * 배열에서 랜덤 요소를 선택합니다.
 * 
 * @param array 선택할 배열
 * @returns 랜덤 요소
 * 
 * @example
 * ```typescript
 * const random = randomChoice([1, 2, 3, 4, 5]);
 * // 배열의 랜덤 요소
 * ```
 */
export function randomChoice<T>(array: T[]): T | undefined {
  if (isEmptyArray(array)) return undefined;
  return array[Math.floor(Math.random() * array.length)];
}

/**
 * 배열에서 지정된 개수의 랜덤 요소를 선택합니다.
 * 
 * @param array 선택할 배열
 * @param count 선택할 개수
 * @returns 랜덤 요소들의 배열
 * 
 * @example
 * ```typescript
 * const random = randomChoices([1, 2, 3, 4, 5], 3);
 * // [2, 5, 1] (랜덤)
 * ```
 */
export function randomChoices<T>(array: T[], count: number): T[] {
  if (isEmptyArray(array) || count <= 0) return [];
  
  const shuffled = shuffle(array);
  return shuffled.slice(0, Math.min(count, array.length));
}

/**
 * 배열의 합을 계산합니다.
 * 
 * @param array 숫자 배열
 * @returns 합계
 * 
 * @example
 * ```typescript
 * const sum = sum([1, 2, 3, 4, 5]);
 * // 15
 * ```
 */
export function sumArray(array: number[]): number {
  return array.reduce((acc, num) => acc + num, 0);
}

/**
 * 배열의 평균을 계산합니다.
 * 
 * @param array 숫자 배열
 * @returns 평균
 * 
 * @example
 * ```typescript
 * const average = average([1, 2, 3, 4, 5]);
 * // 3
 * ```
 */
export function averageArray(array: number[]): number {
  if (isEmptyArray(array)) return 0;
  return sumArray(array) / array.length;
}

/**
 * 배열의 최대값을 찾습니다.
 * 
 * @param array 숫자 배열
 * @returns 최대값
 * 
 * @example
 * ```typescript
 * const max = max([1, 2, 3, 4, 5]);
 * // 5
 * ```
 */
export function maxArray(array: number[]): number | undefined {
  if (isEmptyArray(array)) return undefined;
  return Math.max(...array);
}

/**
 * 배열의 최소값을 찾습니다.
 * 
 * @param array 숫자 배열
 * @returns 최소값
 * 
 * @example
 * ```typescript
 * const min = min([1, 2, 3, 4, 5]);
 * // 1
 * ```
 */
export function minArray(array: number[]): number | undefined {
  if (isEmptyArray(array)) return undefined;
  return Math.min(...array);
}

/**
 * 배열의 중간값을 계산합니다.
 * 
 * @param array 숫자 배열
 * @returns 중간값
 * 
 * @example
 * ```typescript
 * const median = median([1, 2, 3, 4, 5]);
 * // 3
 * ```
 */
export function medianArray(array: number[]): number | undefined {
  if (isEmptyArray(array)) return undefined;
  
  const sorted = [...array].sort((a, b) => a - b);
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
 * @param array 숫자 배열
 * @returns 최빈값
 * 
 * @example
 * ```typescript
 * const mode = mode([1, 2, 2, 3, 3, 3]);
 * // 3
 * ```
 */
export function modeArray(array: number[]): number | undefined {
  if (isEmptyArray(array)) return undefined;
  
  const frequency: { [key: number]: number } = {};
  let maxCount = 0;
  let mode = array[0];
  
  for (const num of array) {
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
 * @param array 숫자 배열
 * @returns 표준편차
 * 
 * @example
 * ```typescript
 * const stdDev = standardDeviation([1, 2, 3, 4, 5]);
 * // 1.4142135623730951
 * ```
 */
export function standardDeviationArray(array: number[]): number {
  if (isEmptyArray(array)) return 0;
  
  const avg = averageArray(array);
  const squaredDiffs = array.map(num => Math.pow(num - avg, 2));
  const variance = averageArray(squaredDiffs);
  
  return Math.sqrt(variance);
}

/**
 * 배열의 분산을 계산합니다.
 * 
 * @param array 숫자 배열
 * @returns 분산
 * 
 * @example
 * ```typescript
 * const variance = variance([1, 2, 3, 4, 5]);
 * // 2
 * ```
 */
export function varianceArray(array: number[]): number {
  if (isEmptyArray(array)) return 0;
  
  const avg = averageArray(array);
  const squaredDiffs = array.map(num => Math.pow(num - avg, 2));
  
  return averageArray(squaredDiffs);
}

/**
 * 배열을 지정된 크기로 나누어 페이지네이션합니다.
 * 
 * @param array 페이지네이션할 배열
 * @param page 페이지 번호 (1부터 시작)
 * @param pageSize 페이지 크기
 * @returns 페이지네이션 결과
 * 
 * @example
 * ```typescript
 * const paginated = paginate([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 2, 3);
 * // { data: [4, 5, 6], page: 2, pageSize: 3, total: 10, totalPages: 4 }
 * ```
 */
export function paginate<T>(array: T[], page: number, pageSize: number): {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
} {
  const total = array.length;
  const totalPages = Math.ceil(total / pageSize);
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  
  return {
    data: array.slice(startIndex, endIndex),
    page,
    pageSize,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
}

/**
 * 배열을 지정된 키로 정렬하고 페이지네이션합니다.
 * 
 * @param array 정렬 및 페이지네이션할 배열
 * @param key 정렬 기준이 될 키
 * @param page 페이지 번호 (1부터 시작)
 * @param pageSize 페이지 크기
 * @param direction 정렬 방향 ('asc' | 'desc', 기본값: 'asc')
 * @returns 정렬 및 페이지네이션 결과
 * 
 * @example
 * ```typescript
 * const sortedPaginated = sortAndPaginate([{id: 3}, {id: 1}, {id: 2}], 'id', 1, 2);
 * // { data: [{id: 1}, {id: 2}], page: 1, pageSize: 2, total: 3, totalPages: 2 }
 * ```
 */
export function sortAndPaginate<T>(array: T[], key: keyof T, page: number, pageSize: number, direction: 'asc' | 'desc' = 'asc'): {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
} {
  const sorted = sortBy(array, key, direction);
  return paginate(sorted, page, pageSize);
}

/**
 * 배열을 지정된 키로 그룹화하고 각 그룹의 개수를 계산합니다.
 * 
 * @param array 그룹화할 배열
 * @param key 그룹화 기준이 될 키
 * @returns 그룹별 개수
 * 
 * @example
 * ```typescript
 * const counted = countBy([{type: 'A'}, {type: 'B'}, {type: 'A'}], 'type');
 * // {A: 2, B: 1}
 * ```
 */
export function countBy<T>(array: T[], key: keyof T): Record<string, number> {
  return array.reduce((counts, item) => {
    const groupKey = String(item[key]);
    counts[groupKey] = (counts[groupKey] || 0) + 1;
    return counts;
  }, {} as Record<string, number>);
}

/**
 * 배열을 지정된 키로 그룹화하고 각 그룹의 합을 계산합니다.
 * 
 * @param array 그룹화할 배열
 * @param key 그룹화 기준이 될 키
 * @param valueKey 합을 계산할 값의 키
 * @returns 그룹별 합
 * 
 * @example
 * ```typescript
 * const summed = sumBy([{type: 'A', value: 10}, {type: 'B', value: 20}, {type: 'A', value: 30}], 'type', 'value');
 * // {A: 40, B: 20}
 * ```
 */
export function sumBy<T>(array: T[], key: keyof T, valueKey: keyof T): Record<string, number> {
  return array.reduce((sums, item) => {
    const groupKey = String(item[key]);
    const value = Number(item[valueKey]) || 0;
    sums[groupKey] = (sums[groupKey] || 0) + value;
    return sums;
  }, {} as Record<string, number>);
}

/**
 * 배열을 지정된 키로 그룹화하고 각 그룹의 평균을 계산합니다.
 * 
 * @param array 그룹화할 배열
 * @param key 그룹화 기준이 될 키
 * @param valueKey 평균을 계산할 값의 키
 * @returns 그룹별 평균
 * 
 * @example
 * ```typescript
 * const averaged = averageBy([{type: 'A', value: 10}, {type: 'B', value: 20}, {type: 'A', value: 30}], 'type', 'value');
 * // {A: 20, B: 20}
 * ```
 */
export function averageBy<T>(array: T[], key: keyof T, valueKey: keyof T): Record<string, number> {
  const grouped = groupBy(array, key);
  const result: Record<string, number> = {};
  
  for (const [groupKey, items] of Object.entries(grouped)) {
    const values = items.map(item => Number(item[valueKey]) || 0);
    result[groupKey] = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
  }
  
  return result;
}

/**
 * 배열을 지정된 키로 그룹화하고 각 그룹의 최대값을 찾습니다.
 * 
 * @param array 그룹화할 배열
 * @param key 그룹화 기준이 될 키
 * @param valueKey 최대값을 찾을 값의 키
 * @returns 그룹별 최대값
 * 
 * @example
 * ```typescript
 * const maxed = maxBy([{type: 'A', value: 10}, {type: 'B', value: 20}, {type: 'A', value: 30}], 'type', 'value');
 * // {A: 30, B: 20}
 * ```
 */
export function maxBy<T>(array: T[], key: keyof T, valueKey: keyof T): Record<string, number> {
  const grouped = groupBy(array, key);
  const result: Record<string, number> = {};
  
  for (const [groupKey, items] of Object.entries(grouped)) {
    const values = items.map(item => Number(item[valueKey]) || 0);
    result[groupKey] = values.length > 0 ? Math.max(...values) : 0;
  }
  
  return result;
}

/**
 * 배열을 지정된 키로 그룹화하고 각 그룹의 최소값을 찾습니다.
 * 
 * @param array 그룹화할 배열
 * @param key 그룹화 기준이 될 키
 * @param valueKey 최소값을 찾을 값의 키
 * @returns 그룹별 최소값
 * 
 * @example
 * ```typescript
 * const mined = minBy([{type: 'A', value: 10}, {type: 'B', value: 20}, {type: 'A', value: 30}], 'type', 'value');
 * // {A: 10, B: 20}
 * ```
 */
export function minBy<T>(array: T[], key: keyof T, valueKey: keyof T): Record<string, number> {
  const grouped = groupBy(array, key);
  const result: Record<string, number> = {};
  
  for (const [groupKey, items] of Object.entries(grouped)) {
    const values = items.map(item => Number(item[valueKey]) || 0);
    result[groupKey] = values.length > 0 ? Math.min(...values) : 0;
  }
  
  return result;
}
