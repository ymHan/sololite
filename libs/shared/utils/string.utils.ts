/**
 * 문자열 처리 유틸리티 함수들
 * 
 * 문자열 조작, 검증, 변환 등을 위한 공통 유틸리티 함수들을 제공합니다.
 * 
 * @file string.utils.ts
 */

/**
 * 문자열을 소문자로 변환합니다.
 * 
 * @param str 변환할 문자열
 * @returns 소문자로 변환된 문자열
 * 
 * @example
 * ```typescript
 * const lower = toLowerCase('Hello World');
 * // "hello world"
 * ```
 */
export function toLowerCase(str: string): string {
  return str.toLowerCase();
}

/**
 * 문자열을 대문자로 변환합니다.
 * 
 * @param str 변환할 문자열
 * @returns 대문자로 변환된 문자열
 * 
 * @example
 * ```typescript
 * const upper = toUpperCase('hello world');
 * // "HELLO WORLD"
 * ```
 */
export function toUpperCase(str: string): string {
  return str.toUpperCase();
}

/**
 * 문자열의 앞뒤 공백을 제거합니다.
 * 
 * @param str 처리할 문자열
 * @returns 공백이 제거된 문자열
 * 
 * @example
 * ```typescript
 * const trimmed = trim('  hello world  ');
 * // "hello world"
 * ```
 */
export function trim(str: string): string {
  return str.trim();
}

/**
 * 문자열이 비어있는지 확인합니다.
 * 
 * @param str 확인할 문자열
 * @returns 비어있는지 여부
 * 
 * @example
 * ```typescript
 * const isEmpty = isEmptyString('');
 * // true
 * 
 * const isNotEmpty = isEmptyString('hello');
 * // false
 * ```
 */
export function isEmptyString(str: string): boolean {
  return !str || str.trim().length === 0;
}

/**
 * 문자열이 비어있지 않은지 확인합니다.
 * 
 * @param str 확인할 문자열
 * @returns 비어있지 않은지 여부
 * 
 * @example
 * ```typescript
 * const isNotEmpty = isNotEmptyString('hello');
 * // true
 * 
 * const isEmpty = isNotEmptyString('');
 * // false
 * ```
 */
export function isNotEmptyString(str: string): boolean {
  return Boolean(str && str.trim().length > 0);
}

/**
 * 문자열을 지정된 구분자로 분할합니다.
 * 
 * @param str 분할할 문자열
 * @param separator 구분자
 * @returns 분할된 문자열 배열
 * 
 * @example
 * ```typescript
 * const parts = split('a,b,c', ',');
 * // ['a', 'b', 'c']
 * ```
 */
export function split(str: string, separator: string): string[] {
  return str.split(separator);
}

/**
 * 문자열 배열을 지정된 구분자로 연결합니다.
 * 
 * @param parts 연결할 문자열 배열
 * @param separator 구분자
 * @returns 연결된 문자열
 * 
 * @example
 * ```typescript
 * const joined = join(['a', 'b', 'c'], ',');
 * // "a,b,c"
 * ```
 */
export function join(parts: string[], separator: string): string {
  return parts.join(separator);
}

/**
 * 문자열에서 지정된 패턴을 다른 문자열로 치환합니다.
 * 
 * @param str 원본 문자열
 * @param searchValue 찾을 문자열 또는 정규식
 * @param replaceValue 치환할 문자열
 * @returns 치환된 문자열
 * 
 * @example
 * ```typescript
 * const replaced = replace('hello world', 'world', 'universe');
 * // "hello universe"
 * ```
 */
export function replace(str: string, searchValue: string | RegExp, replaceValue: string): string {
  return str.replace(searchValue, replaceValue);
}

/**
 * 문자열이 특정 문자열로 시작하는지 확인합니다.
 * 
 * @param str 확인할 문자열
 * @param prefix 접두사
 * @returns 시작하는지 여부
 * 
 * @example
 * ```typescript
 * const starts = startsWith('hello world', 'hello');
 * // true
 * ```
 */
export function startsWith(str: string, prefix: string): boolean {
  return str.startsWith(prefix);
}

/**
 * 문자열이 특정 문자열로 끝나는지 확인합니다.
 * 
 * @param str 확인할 문자열
 * @param suffix 접미사
 * @returns 끝나는지 여부
 * 
 * @example
 * ```typescript
 * const ends = endsWith('hello world', 'world');
 * // true
 * ```
 */
export function endsWith(str: string, suffix: string): boolean {
  return str.endsWith(suffix);
}

/**
 * 문자열이 특정 문자열을 포함하는지 확인합니다.
 * 
 * @param str 확인할 문자열
 * @param searchString 찾을 문자열
 * @returns 포함하는지 여부
 * 
 * @example
 * ```typescript
 * const includes = includes('hello world', 'world');
 * // true
 * ```
 */
export function includes(str: string, searchString: string): boolean {
  return str.includes(searchString);
}

/**
 * 문자열의 일부를 추출합니다.
 * 
 * @param str 원본 문자열
 * @param start 시작 인덱스
 * @param end 종료 인덱스 (선택사항)
 * @returns 추출된 문자열
 * 
 * @example
 * ```typescript
 * const substring = substring('hello world', 0, 5);
 * // "hello"
 * ```
 */
export function substring(str: string, start: number, end?: number): string {
  return str.substring(start, end);
}

/**
 * 문자열의 일부를 추출합니다 (slice 방식).
 * 
 * @param str 원본 문자열
 * @param start 시작 인덱스
 * @param end 종료 인덱스 (선택사항)
 * @returns 추출된 문자열
 * 
 * @example
 * ```typescript
 * const sliced = slice('hello world', 0, 5);
 * // "hello"
 * ```
 */
export function slice(str: string, start: number, end?: number): string {
  return str.slice(start, end);
}

/**
 * 문자열에서 특정 문자열의 첫 번째 인덱스를 찾습니다.
 * 
 * @param str 원본 문자열
 * @param searchString 찾을 문자열
 * @param fromIndex 시작 인덱스 (선택사항)
 * @returns 인덱스 (없으면 -1)
 * 
 * @example
 * ```typescript
 * const index = indexOf('hello world', 'world');
 * // 6
 * ```
 */
export function indexOf(str: string, searchString: string, fromIndex?: number): number {
  return str.indexOf(searchString, fromIndex);
}

/**
 * 문자열에서 특정 문자열의 마지막 인덱스를 찾습니다.
 * 
 * @param str 원본 문자열
 * @param searchString 찾을 문자열
 * @param fromIndex 시작 인덱스 (선택사항)
 * @returns 인덱스 (없으면 -1)
 * 
 * @example
 * ```typescript
 * const lastIndex = lastIndexOf('hello world world', 'world');
 * // 12
 * ```
 */
export function lastIndexOf(str: string, searchString: string, fromIndex?: number): number {
  return str.lastIndexOf(searchString, fromIndex);
}

/**
 * 문자열의 길이를 반환합니다.
 * 
 * @param str 확인할 문자열
 * @returns 문자열 길이
 * 
 * @example
 * ```typescript
 * const length = getLength('hello');
 * // 5
 * ```
 */
export function getLength(str: string): number {
  return str.length;
}

/**
 * 문자열을 지정된 길이로 자르고 말줄임표를 추가합니다.
 * 
 * @param str 원본 문자열
 * @param maxLength 최대 길이
 * @param suffix 접미사 (기본값: '...')
 * @returns 잘린 문자열
 * 
 * @example
 * ```typescript
 * const truncated = truncate('hello world', 5);
 * // "hello..."
 * ```
 */
export function truncate(str: string, maxLength: number, suffix: string = '...'): string {
  if (str.length <= maxLength) {
    return str;
  }
  return str.substring(0, maxLength - suffix.length) + suffix;
}

/**
 * 문자열의 첫 글자를 대문자로 변환합니다.
 * 
 * @param str 원본 문자열
 * @returns 첫 글자가 대문자인 문자열
 * 
 * @example
 * ```typescript
 * const capitalized = capitalize('hello world');
 * // "Hello world"
 * ```
 */
export function capitalize(str: string): string {
  if (isEmptyString(str)) {
    return str;
  }
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * 문자열의 각 단어의 첫 글자를 대문자로 변환합니다.
 * 
 * @param str 원본 문자열
 * @returns 각 단어가 대문자인 문자열
 * 
 * @example
 * ```typescript
 * const titleCase = titleCase('hello world');
 * // "Hello World"
 * ```
 */
export function titleCase(str: string): string {
  if (isEmptyString(str)) {
    return str;
  }
  return str
    .split(' ')
    .map(word => capitalize(word))
    .join(' ');
}

/**
 * 문자열을 camelCase로 변환합니다.
 * 
 * @param str 원본 문자열
 * @returns camelCase 문자열
 * 
 * @example
 * ```typescript
 * const camelCase = toCamelCase('hello world');
 * // "helloWorld"
 * ```
 */
export function toCamelCase(str: string): string {
  if (isEmptyString(str)) {
    return str;
  }
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => {
      return index === 0 ? word.toLowerCase() : word.toUpperCase();
    })
    .replace(/\s+/g, '');
}

/**
 * 문자열을 snake_case로 변환합니다.
 * 
 * @param str 원본 문자열
 * @returns snake_case 문자열
 * 
 * @example
 * ```typescript
 * const snakeCase = toSnakeCase('hello world');
 * // "hello_world"
 * ```
 */
export function toSnakeCase(str: string): string {
  if (isEmptyString(str)) {
    return str;
  }
  return str
    .replace(/\W+/g, ' ')
    .split(/ |\B(?=[A-Z])/)
    .map(word => word.toLowerCase())
    .join('_');
}

/**
 * 문자열을 kebab-case로 변환합니다.
 * 
 * @param str 원본 문자열
 * @returns kebab-case 문자열
 * 
 * @example
 * ```typescript
 * const kebabCase = toKebabCase('hello world');
 * // "hello-world"
 * ```
 */
export function toKebabCase(str: string): string {
  if (isEmptyString(str)) {
    return str;
  }
  return str
    .replace(/\W+/g, ' ')
    .split(/ |\B(?=[A-Z])/)
    .map(word => word.toLowerCase())
    .join('-');
}

/**
 * 문자열을 PascalCase로 변환합니다.
 * 
 * @param str 원본 문자열
 * @returns PascalCase 문자열
 * 
 * @example
 * ```typescript
 * const pascalCase = toPascalCase('hello world');
 * // "HelloWorld"
 * ```
 */
export function toPascalCase(str: string): string {
  if (isEmptyString(str)) {
    return str;
  }
  return str
    .replace(/\W+/g, ' ')
    .split(/ |\B(?=[A-Z])/)
    .map(word => capitalize(word))
    .join('');
}

/**
 * 문자열에서 HTML 태그를 제거합니다.
 * 
 * @param str 원본 문자열
 * @returns HTML 태그가 제거된 문자열
 * 
 * @example
 * ```typescript
 * const clean = stripHtmlTags('<p>Hello <b>world</b></p>');
 * // "Hello world"
 * ```
 */
export function stripHtmlTags(str: string): string {
  return str.replace(/<[^>]*>/g, '');
}

/**
 * 문자열에서 특수 문자를 제거합니다.
 * 
 * @param str 원본 문자열
 * @returns 특수 문자가 제거된 문자열
 * 
 * @example
 * ```typescript
 * const clean = removeSpecialChars('hello@world#123');
 * // "helloworld123"
 * ```
 */
export function removeSpecialChars(str: string): string {
  return str.replace(/[^a-zA-Z0-9\s]/g, '');
}

/**
 * 문자열에서 숫자만 추출합니다.
 * 
 * @param str 원본 문자열
 * @returns 숫자만 포함된 문자열
 * 
 * @example
 * ```typescript
 * const numbers = extractNumbers('hello123world456');
 * // "123456"
 * ```
 */
export function extractNumbers(str: string): string {
  return str.replace(/\D/g, '');
}

/**
 * 문자열에서 문자만 추출합니다.
 * 
 * @param str 원본 문자열
 * @returns 문자만 포함된 문자열
 * 
 * @example
 * ```typescript
 * const letters = extractLetters('hello123world456');
 * // "helloworld"
 * ```
 */
export function extractLetters(str: string): string {
  return str.replace(/[^a-zA-Z]/g, '');
}

/**
 * 문자열을 지정된 길이로 패딩합니다.
 * 
 * @param str 원본 문자열
 * @param length 목표 길이
 * @param padString 패딩 문자 (기본값: ' ')
 * @param direction 패딩 방향 ('start' | 'end', 기본값: 'end')
 * @returns 패딩된 문자열
 * 
 * @example
 * ```typescript
 * const padded = pad('hello', 10, '0', 'start');
 * // "00000hello"
 * ```
 */
export function pad(str: string, length: number, padString: string = ' ', direction: 'start' | 'end' = 'end'): string {
  if (str.length >= length) {
    return str;
  }
  
  const padding = padString.repeat(length - str.length);
  return direction === 'start' ? padding + str : str + padding;
}

/**
 * 문자열을 지정된 길이로 자릅니다.
 * 
 * @param str 원본 문자열
 * @param length 목표 길이
 * @param direction 자를 방향 ('start' | 'end', 기본값: 'end')
 * @returns 잘린 문자열
 * 
 * @example
 * ```typescript
 * const truncated = truncateToLength('hello world', 5);
 * // "hello"
 * ```
 */
export function truncateToLength(str: string, length: number, direction: 'start' | 'end' = 'end'): string {
  if (str.length <= length) {
    return str;
  }
  
  return direction === 'start' ? str.slice(-length) : str.slice(0, length);
}
