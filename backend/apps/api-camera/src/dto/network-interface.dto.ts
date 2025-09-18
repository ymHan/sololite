import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OffsetPageRequestDto } from '@libs/common/dto';

export enum NetIfType {
  ETHERNET = 'ethernet',
  WIFI = 'wifi',
  CELLULAR = 'cellular',
}

export class CreateNetworkInterfaceDto {
  @IsUUID()
  device_id!: string;

  @IsEnum(NetIfType)
  if_type!: NetIfType;

  @IsOptional()
  @IsString()
  mac_address?: string;

  @IsOptional()
  @IsString()
  ipv4_address?: string;

  @IsOptional()
  @IsString()
  ipv4_gateway?: string;

  @IsOptional()
  @IsString()
  ipv4_netmask?: string;

  @IsOptional()
  @IsNumber()
  vlan_id?: number;

  @IsOptional()
  @IsBoolean()
  poe_enabled?: boolean;

  @IsOptional()
  @IsNumber()
  mtu?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dns_servers?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ntp_servers?: string[];

  @IsOptional()
  @IsBoolean()
  reachable?: boolean;

  @IsOptional()
  @Type(() => Date)
  last_checked_at?: Date;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateNetworkInterfaceDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsEnum(NetIfType)
  if_type?: NetIfType;

  @IsOptional()
  @IsString()
  mac_address?: string;

  @IsOptional()
  @IsString()
  ipv4_address?: string;

  @IsOptional()
  @IsString()
  ipv4_gateway?: string;

  @IsOptional()
  @IsString()
  ipv4_netmask?: string;

  @IsOptional()
  @IsNumber()
  vlan_id?: number;

  @IsOptional()
  @IsBoolean()
  poe_enabled?: boolean;

  @IsOptional()
  @IsNumber()
  mtu?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dns_servers?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ntp_servers?: string[];

  @IsOptional()
  @IsBoolean()
  reachable?: boolean;

  @IsOptional()
  @Type(() => Date)
  last_checked_at?: Date;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class GetNetworkInterfaceDto {
  @IsString()
  id!: string;
}

export class DeleteNetworkInterfaceDto {
  @IsString()
  id!: string;
}

export class ListNetworkInterfacesDto extends OffsetPageRequestDto {
  @IsUUID()
  device_id!: string;
}
