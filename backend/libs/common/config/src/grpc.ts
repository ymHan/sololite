import { join } from 'path';

export const GRPC_PACKAGES = {
  ADMIN: 'admin',
  AUTH: 'auth',
  BASIC: 'basic',
  CAMERA: 'camera',
  CONTROL: 'control',
  WORKER: 'worker',
  MEDIA: 'media',
  PARTNER: 'partner',
  QUEUE: 'queue',
} as const;

export const GRPC_DEFAULT_PORTS = {
  ADMIN: 50051,
  AUTH: 50052,
  BASIC: 50053,
  CAMERA: 50054,
  CONTROL: 50055,
  WORKER: 50056,
  MEDIA: 50057,
  PARTNER: 50058,
  QUEUE: 50059,
  
} as const;

export function getProtoPath(protoFileName: string): string {
  // protoFileName에서 서비스명 추출 (예: 'admin.proto' -> 'admin')
  const serviceName = protoFileName.replace('.proto', '');
  return join(process.cwd(), 'libs', 'proto', `${serviceName}-service`, protoFileName);
}
