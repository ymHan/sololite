// 임시 타입 정의 - 실제로는 protobuf 컴파일러로 생성되어야 함
export enum FileType {
  FILE_TYPE_UNSPECIFIED = 0,
  FILE_TYPE_IMAGE = 1,
  FILE_TYPE_VIDEO = 2,
  FILE_TYPE_DOCUMENT = 3,
  FILE_TYPE_ARCHIVE = 4,
  FILE_TYPE_AUDIO = 5,
  FILE_TYPE_OTHER = 6,
}

export enum FileStatus {
  FILE_STATUS_UNSPECIFIED = 0,
  FILE_STATUS_UPLOADING = 1,
  FILE_STATUS_COMPLETED = 2,
  FILE_STATUS_FAILED = 3,
  FILE_STATUS_DELETED = 4,
}

export interface FileMetadata {
  id: string;
  original_name: string;
  stored_name: string;
  extension: string;
  mime_type: string;
  size: number;
  file_type: FileType;
  file_path: string;
  file_url: string;
  hash: string;
  uploaded_by: string;
  status: FileStatus;
  description: string;
  tags: string[];
  metadata: Record<string, string>;
  expires_at: string;
  download_count: number;
  last_accessed_at: string;
  created_at: string;
  updated_at: string;
}

export interface FileAccessLog {
  id: string;
  file_id: string;
  user_id: string;
  user_name: string;
  action: string;
  ip_address: string;
  user_agent: string;
  request_headers: Record<string, string>;
  status_code: number;
  response_time: number;
  error_message: string;
  metadata: Record<string, string>;
  created_at: string;
}

export interface UploadFileRequest {
  original_name: string;
  mime_type: string;
  size: number;
  file_data: Uint8Array;
  description: string;
  tags: string[];
  uploaded_by: string;
  expires_at: string;
  metadata: Record<string, string>;
}

export interface UploadFileResponse {
  success: boolean;
  message: string;
  file: FileMetadata | null;
}

export interface GetFileRequest {
  file_id: string;
}

export interface GetFileResponse {
  success: boolean;
  message: string;
  file: FileMetadata | null;
}

export interface GetFilesRequest {
  page: number;
  limit: number;
  file_type: FileType;
  status: FileStatus;
  uploaded_by: string;
  search: string;
  sort_by: string;
  sort_order: string;
}

export interface GetFilesResponse {
  success: boolean;
  message: string;
  files: FileMetadata[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface UpdateFileRequest {
  file_id: string;
  description: string;
  tags: string[];
  expires_at: string;
  metadata: Record<string, string>;
}

export interface UpdateFileResponse {
  success: boolean;
  message: string;
  file: FileMetadata | null;
}

export interface DeleteFileRequest {
  file_id: string;
}

export interface DeleteFileResponse {
  success: boolean;
  message: string;
}

export interface GetDownloadUrlRequest {
  file_id: string;
  expires_in: number;
}

export interface GetDownloadUrlResponse {
  success: boolean;
  message: string;
  download_url: string;
  expires_at: string;
}

export interface GetFileStatisticsRequest {
  user_id: string;
}

export interface GetFileStatisticsResponse {
  success: boolean;
  message: string;
  total_files: number;
  total_size: number;
  files_by_type: Record<string, number>;
  files_by_status: Record<string, number>;
  recent_uploads: number;
}

export interface GetFileAccessLogsRequest {
  file_id: string;
  page: number;
  limit: number;
}

export interface GetFileAccessLogsResponse {
  success: boolean;
  message: string;
  logs: FileAccessLog[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
