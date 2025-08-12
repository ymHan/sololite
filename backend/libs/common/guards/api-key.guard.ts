import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly cs: ConfigService) {}
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const header = this.cs.get<string>('secutiry.apiKeyHeader') ?? 'x-api-key';
    if (!req.headers[header]) throw new UnauthorizedException('Missing API key');
    return true;
  }
}
