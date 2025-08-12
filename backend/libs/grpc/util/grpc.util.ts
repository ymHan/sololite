import { ClientOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

export function makeGrpcOptions(
  protoRelPath: string,
  packageName: string,
  url: string,
): ClientOptions {
  return {
    transport: Transport.GRPC,
    options: {
      package: packageName,
      protoPath: join(process.cwd(), 'libs', 'protos', protoRelPath),
      loader: { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true },
    },
  };
}
