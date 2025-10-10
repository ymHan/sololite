import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import * as FormData from 'form-data';

/**
 * 카메라 HTTP API 서비스
 * 
 * Dahua 카메라의 HTTP API를 호출하는 서비스입니다.
 * 펌웨어 업로드, PTZ 제어 등을 수행합니다.
 */
@Injectable()
export class CameraHttpService {
  private readonly logger = new Logger(CameraHttpService.name);

  /**
   * 카메라 HTTP 클라이언트 생성
   */
  private createClient(ip: string, port: number, username: string, password: string): AxiosInstance {
    return axios.create({
      baseURL: `http://${ip}:${port}`,
      timeout: 30000,
      auth: {
        username,
        password,
      },
      headers: {
        'User-Agent': 'Sololite-Camera-Service/1.0',
      },
    });
  }

  /**
   * 펌웨어 업로드
   * 
   * @param ip 카메라 IP
   * @param port 카메라 포트
   * @param username 사용자명
   * @param password 비밀번호
   * @param firmwareBuffer 펌웨어 파일 버퍼
   * @param onProgress 진행률 콜백 (0-100)
   */
  async uploadFirmware(
    ip: string,
    port: number,
    username: string,
    password: string,
    firmwareBuffer: Buffer,
    onProgress?: (percent: number) => void,
  ): Promise<void> {
    this.logger.log(`Uploading firmware to ${ip}:${port}`);

    const client = this.createClient(ip, port, username, password);

    try {
      // Dahua 카메라 펌웨어 업로드 API
      // /cgi-bin/upgrade_manager.cgi?action=upgrade
      
      const formData = new FormData();
      formData.append('file', firmwareBuffer, {
        filename: 'firmware.bin',
        contentType: 'application/octet-stream',
      });

      const response = await client.post(
        '/cgi-bin/upgrade_manager.cgi?action=upgrade',
        formData,
        {
          headers: formData.getHeaders(),
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total && onProgress) {
              const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              onProgress(percent);
            }
          },
        },
      );

      this.logger.log(`Firmware upload response: ${response.status}`);

      if (response.status !== 200) {
        throw new Error(`Upload failed with status ${response.status}`);
      }
    } catch (error) {
      this.logger.error(`Firmware upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  /**
   * 펌웨어 버전 조회
   */
  async getFirmwareVersion(
    ip: string,
    port: number,
    username: string,
    password: string,
  ): Promise<string> {
    const client = this.createClient(ip, port, username, password);

    try {
      // Dahua 카메라 시스템 정보 API
      const response = await client.get('/cgi-bin/magicBox.cgi?action=getSystemInfo');
      
      // 응답 파싱 (예: softwareVersion=2.840.0000000.39.R)
      const data = response.data as string;
      const match = data.match(/softwareVersion=([^\r\n]+)/);
      
      if (match && match[1]) {
        return match[1].trim();
      }

      throw new Error('Could not parse firmware version from response');
    } catch (error) {
      this.logger.error(`Failed to get firmware version: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  /**
   * 카메라 재부팅
   */
  async reboot(
    ip: string,
    port: number,
    username: string,
    password: string,
  ): Promise<void> {
    const client = this.createClient(ip, port, username, password);

    try {
      await client.get('/cgi-bin/magicBox.cgi?action=reboot');
      this.logger.log(`Camera reboot initiated: ${ip}:${port}`);
    } catch (error) {
      this.logger.error(`Failed to reboot camera: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }

  /**
   * 카메라 온라인 확인
   */
  async isOnline(
    ip: string,
    port: number,
    username: string,
    password: string,
    timeoutMs: number = 5000,
  ): Promise<boolean> {
    const client = this.createClient(ip, port, username, password);
    client.defaults.timeout = timeoutMs;

    try {
      const response = await client.get('/cgi-bin/magicBox.cgi?action=getSystemInfo');
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }
}

