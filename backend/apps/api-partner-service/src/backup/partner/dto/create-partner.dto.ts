import { IsString, IsOptional, IsEmail } from 'class-validator';

export class CreatePartnerDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsEmail()
  contact_email?: string;

  @IsOptional()
  @IsString()
  type?: string;
}
