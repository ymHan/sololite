/**
 * 오프셋 페이지네이션 입력 타입
 * - page: 현재 페이지 번호 (1-base)
 * - pageSize: 한 페이지에 표시할 항목 수
 */
export type OffsetInput = { page?: number; pageSize?: number };

/**
 * 오프셋 페이지네이션 계산 유틸
 *
 * @param page 기본값 1, 최소 1 이상
 * @param pageSize 기본값 20, 최소 1, 최대 100 제한
 *
 * @returns page, pageSize, skip, take 값을 반환
 * - skip: SQL OFFSET 값
 * - take: SQL LIMIT 값
 */
export const normOffset = ({ page = 1, pageSize = 20 }: OffsetInput) => {
  // 페이지 번호 보정 (1 미만 방지)
  const p = Math.max(1, Math.floor(page));
  // 페이지 크기 보정 (1 미만 방지, 100 초과 방지)
  const s = Math.min(100, Math.max(1, Math.floor(pageSize)));
  return {
    page: p, // 보정된 페이지 번호
    pageSize: s, // 보정된 페이지 크기
    skip: (p - 1) * s, // OFFSET: (page-1)*pageSize
    take: s, // LIMIT
  };
};

/**
 * 페이지네이션 입력 파라미터 정규화 (문자열 버전)
 * @param offset 문자열 형태의 오프셋 파라미터
 * @returns 정규화된 오프셋 객체
 */
export const normOffsetFromString = (offset?: string) => {
  const parsedPage = offset ? Number.parseInt(offset, 10) : NaN;
  const page = Number.isNaN(parsedPage) ? 1 : parsedPage;
  const normalizedPage = Math.max(1, page);
  const pageSize = 20;
  return {
    page: normalizedPage,
    pageSize,
    skip: (normalizedPage - 1) * pageSize,
    take: pageSize,
  };
};

/**
 * 페이지네이션 리미트 파라미터 정규화
 * @param limit 문자열 형태의 리미트 파라미터
 * @returns 정규화된 리미트 객체
 */
export const normLimit = (limit?: string) => {
  const parsedPageSize = limit ? Number.parseInt(limit, 10) : NaN;
  const pageSize = Number.isNaN(parsedPageSize) ? 20 : parsedPageSize;
  const normalizedPageSize = Math.min(100, Math.max(1, pageSize));
  return {
    page: 1,
    pageSize: normalizedPageSize,
    skip: 0,
    take: normalizedPageSize,
  };
};

/**
 * 커서 페이지네이션 입력 타입
 * - cursor: 마지막으로 읽은 레코드의 키 값(보통 ID나 정렬 기준 값)
 * - limit: 한 번에 가져올 최대 레코드 수
 */
export type CursorInput = { cursor?: string; limit?: number };

/**
 * 커서 인코딩 (키 값을 base64 문자열로 변환)
 *
 * @param key DB 기본키 또는 정렬 기준 컬럼 값
 * @returns base64로 인코딩된 문자열 (proto/HTTP 응답에 안전하게 전달 가능)
 */
export const encodeCursor = (key: string | number) => Buffer.from(String(key)).toString('base64');

/**
 * 커서 디코딩 (base64 문자열을 원래 키 값으로 복원)
 *
 * @param c base64 인코딩된 커서 문자열
 * @returns 디코딩된 문자열 (원래의 PK나 정렬 기준 값)
 */
export const decodeCursor = (c?: string) =>
  c ? Buffer.from(c, 'base64').toString('utf8') : undefined;
