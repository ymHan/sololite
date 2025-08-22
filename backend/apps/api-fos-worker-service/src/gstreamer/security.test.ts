/**
 * GStreamer Service Security Tests
 * 
 * 보안 기능 테스트를 위한 테스트 파일
 */

import { GStreamerService, SignedRequest, SecurityConfig } from './gstreamer.service';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

// Mock ConfigService
const mockConfigService = {
  get: jest.fn((key: string) => {
    const config: any = {
      'environment.maxConcurrentPipelines': 4,
      'security.hmacSecret': 'test-secret-key',
      'security.hmacAlgorithm': 'sha256',
      'security.allowedNetworks': ['10.0.0.0/8', '192.168.0.0/16'],
      'security.vlanConfig.worker': 30,
      'security.vlanConfig.controller': 20,
      'security.firewallRules.rtmpPort': 1935,
      'security.firewallRules.workerApiPort': 3000,
      'security.firewallRules.allowedIps': ['192.168.1.100'],
      'security.processTimeout.sigterm': 5000,
      'security.processTimeout.sigkill': 3000,
    };
    return config[key];
  }),
};

describe('GStreamerService Security', () => {
  let service: GStreamerService;

  beforeEach(() => {
    service = new GStreamerService(mockConfigService as any);
  });

  describe('HMAC Signature Validation', () => {
    it('should validate correct HMAC signature', () => {
      const payload = { test: 'data' };
      const timestamp = Date.now();
      const nonce = crypto.randomBytes(16).toString('hex');
      const secret = 'test-secret-key';
      
      const message = `${timestamp}:${nonce}:${JSON.stringify(payload)}`;
      const signature = crypto
        .createHmac('sha256', secret)
        .update(message)
        .digest('hex');

      const signedRequest: SignedRequest = {
        signature,
        timestamp,
        nonce,
        payload,
      };

      const result = service.validateHmacSignature(signedRequest, '192.168.1.100');
      expect(result).toBe(true);
    });

    it('should reject invalid HMAC signature', () => {
      const signedRequest: SignedRequest = {
        signature: 'invalid-signature',
        timestamp: Date.now(),
        nonce: crypto.randomBytes(16).toString('hex'),
        payload: { test: 'data' },
      };

      const result = service.validateHmacSignature(signedRequest, '192.168.1.100');
      expect(result).toBe(false);
    });

    it('should reject expired timestamp', () => {
      const payload = { test: 'data' };
      const timestamp = Date.now() - 400000; // 6분 전 (5분 초과)
      const nonce = crypto.randomBytes(16).toString('hex');
      const secret = 'test-secret-key';
      
      const message = `${timestamp}:${nonce}:${JSON.stringify(payload)}`;
      const signature = crypto
        .createHmac('sha256', secret)
        .update(message)
        .digest('hex');

      const signedRequest: SignedRequest = {
        signature,
        timestamp,
        nonce,
        payload,
      };

      const result = service.validateHmacSignature(signedRequest, '192.168.1.100');
      expect(result).toBe(false);
    });
  });

  describe('Network Security Validation', () => {
    it('should allow controller VLAN access', () => {
      const result = service.validateNetworkSecurity('192.168.20.100');
      expect(result.isAllowed).toBe(true);
      expect(result.clientVlan).toBe(20);
      expect(result.firewallStatus).toBe('allowed');
    });

    it('should allow worker VLAN access', () => {
      const result = service.validateNetworkSecurity('192.168.30.100');
      expect(result.isAllowed).toBe(true);
      expect(result.clientVlan).toBe(30);
      expect(result.firewallStatus).toBe('allowed');
    });

    it('should block unauthorized network access', () => {
      const result = service.validateNetworkSecurity('192.168.99.100');
      expect(result.isAllowed).toBe(false);
      expect(result.firewallStatus).toBe('blocked');
    });

    it('should allow whitelisted IPs', () => {
      const result = service.validateNetworkSecurity('192.168.1.100');
      expect(result.isAllowed).toBe(true);
      expect(result.firewallStatus).toBe('allowed');
    });
  });

  describe('CIDR Network Validation', () => {
    it('should validate IP in allowed network range', () => {
      const allowedNetworks = ['10.0.0.0/8', '192.168.0.0/16'];
      
      expect(service['isIpInAllowedNetworks']('10.1.2.3')).toBe(true);
      expect(service['isIpInAllowedNetworks']('192.168.1.100')).toBe(true);
      expect(service['isIpInAllowedNetworks']('172.16.1.1')).toBe(false);
    });

    it('should handle CIDR notation correctly', () => {
      expect(service['isIpInCidr']('192.168.1.100', '192.168.1.0/24')).toBe(true);
      expect(service['isIpInCidr']('192.168.2.100', '192.168.1.0/24')).toBe(false);
      expect(service['isIpInCidr']('10.0.0.1', '10.0.0.0/8')).toBe(true);
    });
  });

  describe('Process Lifecycle Management', () => {
    it('should set process kill timeout', () => {
      const mockProcess = {
        kill: jest.fn(),
        killed: false,
      } as any;

      service['setProcessKillTimeout']('test-pipeline', mockProcess);
      
      expect(service['processKillTimeouts'].has('test-pipeline')).toBe(true);
    });

    it('should clear process kill timeout', () => {
      const mockProcess = {
        kill: jest.fn(),
        killed: false,
      } as any;

      service['setProcessKillTimeout']('test-pipeline', mockProcess);
      service['clearProcessKillTimeout']('test-pipeline');
      
      expect(service['processKillTimeouts'].has('test-pipeline')).toBe(false);
    });

    it('should mark process as zombie', () => {
      const mockProcess = {
        kill: jest.fn(),
        killed: false,
      } as any;

      service['markProcessAsZombie']('test-pipeline', mockProcess);
      
      expect(service['zombieProcesses'].has('test-pipeline')).toBe(true);
    });
  });

  describe('Security Configuration', () => {
    it('should initialize security config correctly', () => {
      expect(service['securityConfig']).toBeDefined();
      expect(service['securityConfig'].hmacAlgorithm).toBe('sha256');
      expect(service['securityConfig'].vlanConfig.worker).toBe(30);
      expect(service['securityConfig'].vlanConfig.controller).toBe(20);
      expect(service['securityConfig'].processTimeout.sigterm).toBe(5000);
      expect(service['securityConfig'].processTimeout.sigkill).toBe(3000);
    });

    it('should provide security status', () => {
      const status = service.getSecurityStatus();
      
      expect(status.hmacConfig).toBeDefined();
      expect(status.networkSecurity).toBeDefined();
      expect(status.processManagement).toBeDefined();
      expect(status.securityMetrics).toBeDefined();
    });
  });
});

// HMAC 서명 생성 유틸리티 함수
export const createTestHmacSignature = (
  payload: any,
  secret: string = 'test-secret-key',
  algorithm: string = 'sha256'
): SignedRequest => {
  const timestamp = Date.now();
  const nonce = crypto.randomBytes(16).toString('hex');
  
  const message = `${timestamp}:${nonce}:${JSON.stringify(payload)}`;
  const signature = crypto
    .createHmac(algorithm, secret)
    .update(message)
    .digest('hex');
    
  return {
    signature,
    timestamp,
    nonce,
    payload,
  };
};

// 네트워크 보안 테스트 헬퍼
export const testNetworkSecurity = (service: GStreamerService, ip: string) => {
  return service.validateNetworkSecurity(ip);
};

// 보안 검증이 포함된 작업 제출 테스트
export const testSecureJobSubmission = async (
  service: GStreamerService,
  jobData: any,
  clientIp: string = '192.168.20.100'
) => {
  const signedRequest = createTestHmacSignature(jobData);
  
  try {
    const result = await service.submitOverlayJobWithSecurity(
      jobData,
      signedRequest,
      clientIp
    );
    return { success: true, result };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
