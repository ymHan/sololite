import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigModuleOptions } from '@nestjs/config';

export interface CommonConfigRegisterOptions {
  envFilePath: string[];
  validationSchema: any;
  load: Array<() => Record<string, any>>;
  isGlobal?: boolean;
  cache?: boolean;
  // gRPC 설정 추가
  grpcPort?: number;
}

@Module({})
export class CommonConfigModule {
  static register(opts: CommonConfigRegisterOptions): DynamicModule {
    const options: ConfigModuleOptions = {
      isGlobal: opts.isGlobal ?? true,
      cache: opts.cache ?? true,
      envFilePath: opts.envFilePath,
      validationSchema: opts.validationSchema,
      load: opts.load,
    };
    return {
      module: CommonConfigModule,
      imports: [ConfigModule.forRoot(options)],
      exports: [ConfigModule],
    };
  }
}
