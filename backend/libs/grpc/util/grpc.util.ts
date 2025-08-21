import { existsSync, readdirSync, statSync } from 'fs';
import { ClientOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

function findFirstExistingDir(candidates: string[]) {
  for (const d of candidates) if (existsSync(d) && statSync(d).isDirectory()) return d;
  return null;
}

function collectProtoFiles(dir: string, acc: string[] = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) collectProtoFiles(p, acc);
    else if (name.endsWith('.proto')) acc.push(p);
  }
  return acc;
}

export function resolveServiceProtos(serviceDir: string): string[] {
  const candidates = [
    join(process.cwd(), 'libs', 'proto', serviceDir),
    join(__dirname, '..', '..', 'lbis', 'proto', serviceDir),
    join(__dirname, '..', '..', '..', 'libs', 'proto', serviceDir),
  ];
  const base = findFirstExistingDir(candidates);
  if (!base) {
    throw new Error(
      `Proto dir not found for "${serviceDir}". Tried:\n` + candidates.map(d => `- ${d}`).join('\n'),
    );
  }
  const files = collectProtoFiles(base);
  if (files.length === 0) {
    throw new Error(`No .proto files found in "${base}".`);
  }
  return files;
}

export function makeGrpcOptions(
  serviceDir: string,
  packageName: string,
  url: string,
): ClientOptions {
  const protoFiles = resolveServiceProtos(serviceDir);
  
  return {
    transport: Transport.GRPC,
    options: {
      package: packageName,
      protoPath: protoFiles[0], // 첫 번째 .proto 파일 사용
      loader: { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true },
    },
  };
}


