import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  partnerId: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class ValidateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  apiKey: string;
}

export class RevokeApiKeyDto {
  @IsString()
  @IsNotEmpty()
  apiKeyId: string;
}
