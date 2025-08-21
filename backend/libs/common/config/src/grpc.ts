import { join } from 'path';

export const GRPC_PACKAGES = {
  ADMIN: 'admin',
  AUTH: 'auth',
  PARTNER: 'partner',
  CAMERA: 'camera',
  QUEUE: 'queue',
  MEDIA: 'media',
  // BASIC: 'basic',
} as const;

export const GRPC_DEFAULT_PORTS = {
  ADMIN: 50051,
  AUTH: 50052,
  PARTNER: 50053,
  CAMERA: 50054,
  QUEUE: 50055,
  MEDIA: 50056,
  // BASIC: 50057,
} as const;

export function getProtoPath(protoFileName: string): string {
  // protoFileName에서 서비스명 추출 (예: 'admin.proto' -> 'admin')
  const serviceName = protoFileName.replace('.proto', '');
  return join(process.cwd(), 'libs', 'proto', `${serviceName}-service`, protoFileName);
}
