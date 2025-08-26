import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const Partner = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const partner = request.partner;

    if (!partner) {
      return null;
    }

    // 특정 필드만 반환하도록 요청된 경우
    if (data) {
      return partner[data];
    }

    // 전체 파트너 정보 반환
    return partner;
  },
);
