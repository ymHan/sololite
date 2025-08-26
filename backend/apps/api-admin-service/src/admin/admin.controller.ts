import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { CreateAdminDto, UpdateAdminDto, LoginAdminDto } from '../dto';
import { Admin, AdminStatus } from '../entities';

@ApiTags('Admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post()
  @ApiOperation({ summary: '관리자 생성' })
  @ApiResponse({ status: 201, description: '관리자가 성공적으로 생성되었습니다.' })
  @ApiResponse({ status: 409, description: '이미 존재하는 이메일입니다.' })
  async create(@Body() createAdminDto: CreateAdminDto): Promise<Admin> {
    return this.adminService.create(createAdminDto);
  }

  @Get()
  @ApiOperation({ summary: '모든 관리자 조회' })
  @ApiResponse({ status: 200, description: '관리자 목록을 성공적으로 조회했습니다.' })
  async findAll(): Promise<Admin[]> {
    return this.adminService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '특정 관리자 조회' })
  @ApiResponse({ status: 200, description: '관리자를 성공적으로 조회했습니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  async findOne(@Param('id') id: string): Promise<Admin> {
    return this.adminService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '관리자 정보 수정' })
  @ApiResponse({ status: 200, description: '관리자 정보가 성공적으로 수정되었습니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  @ApiResponse({ status: 409, description: '이미 존재하는 이메일입니다.' })
  async update(
    @Param('id') id: string,
    @Body() updateAdminDto: UpdateAdminDto,
  ): Promise<Admin> {
    return this.adminService.update(id, updateAdminDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '관리자 삭제 (소프트 삭제)' })
  @ApiResponse({ status: 200, description: '관리자가 성공적으로 삭제되었습니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string): Promise<void> {
    return this.adminService.remove(id);
  }

  @Post('login')
  @ApiOperation({ summary: '관리자 로그인' })
  @ApiResponse({ status: 200, description: '로그인이 성공했습니다.' })
  @ApiResponse({ status: 400, description: '이메일 또는 비밀번호가 올바르지 않습니다.' })
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginAdminDto: LoginAdminDto): Promise<Admin> {
    return this.adminService.login(loginAdminDto);
  }

  @Post(':id/change-password')
  @ApiOperation({ summary: '비밀번호 변경' })
  @ApiResponse({ status: 200, description: '비밀번호가 성공적으로 변경되었습니다.' })
  @ApiResponse({ status: 400, description: '기존 비밀번호가 올바르지 않습니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Param('id') id: string,
    @Body() body: { oldPassword: string; newPassword: string },
  ): Promise<void> {
    return this.adminService.changePassword(id, body.oldPassword, body.newPassword);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: '관리자 상태 변경' })
  @ApiResponse({ status: 200, description: '상태가 성공적으로 변경되었습니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: AdminStatus },
  ): Promise<Admin> {
    return this.adminService.updateStatus(id, body.status);
  }
}
