import { ConfigService } from '@nestjs/config';

export const getDatabaseReplicationConfig = (config: ConfigService) => ({
  master: {
    host: config.get<string>('DB_HOST'),
    port: config.get<number>('DB_WRITE_PORT'),
    username: config.get<string>('DB_USER'),
    password: config.get<string>('DB_PASSWORD'),
    database: config.get<string>('DB_NAME'),
  },
  slaves: [
    {
      host: config.get<string>('DB_HOST'),
      port: config.get<number>('DB_READ_PORT'),
      username: config.get<string>('DB_USER'),
      password: config.get<string>('DB_PASSWORD'),
      database: config.get<string>('DB_NAME'),
    },
  ],
});
