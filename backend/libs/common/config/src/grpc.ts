import { join } from 'path';

export const GRPC_PACKAGES = {
  ADMIN: 'admin',
  AUTH: 'auth',
  PARTNER: 'partner',
  CAMERA: 'camera',
  QUEUE: 'queue',
  MEDIA: 'media',
} as const;

export const GRPC_DEFAULT_PORTS = {
  ADMIN: 50051,
  AUTH: 50052,
  PARTNER: 50053,
  CAMERA: 50054,
  QUEUE: 50055,
  MEDIA: 50056,
} as const;

export function getProtoPath(protoFileName: string): string {
  return join(process.cwd(), 'libs', 'generated', protoFileName.replace('.proto', ''));
}
