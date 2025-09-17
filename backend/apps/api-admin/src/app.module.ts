import { Module } from '@nestjs/common';
import { AdminModule } from './modules';

@Module({
  imports: [AdminModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
