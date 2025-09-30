import { Module } from '@nestjs/common';
import { CameraControlModule } from './modules/camera-control.module';

/**
 * 📹 카메라 제어 서비스 앱 모듈
 * 전체 애플리케이션의 메인 모듈
 */
@Module({
  imports: [CameraControlModule],
})
export class AppModule {}
