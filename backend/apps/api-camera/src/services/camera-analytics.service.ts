import { Injectable, Logger } from '@nestjs/common';
import { DeviceService } from './device.service';
import { StreamProfileService } from './stream-profile.service';
import { HealthCheckService } from './health-check.service';
import { AuditLogService } from './audit-log.service';

export interface DeviceAnalytics {
  deviceId: string;
  uptime: number;
  averageResponseTime: number;
  healthScore: number;
  streamQuality: 'excellent' | 'good' | 'fair' | 'poor';
  lastMaintenance: Date;
  maintenanceDue: boolean;
  performanceTrend: 'improving' | 'stable' | 'declining';
}

export interface SystemAnalytics {
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  averageUptime: number;
  systemHealthScore: number;
  topPerformingModels: Array<{
    modelCode: string;
    count: number;
    averageHealthScore: number;
  }>;
  performanceIssues: Array<{
    deviceId: string;
    issue: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    recommendation: string;
  }>;
}

export interface StreamAnalytics {
  totalStreams: number;
  activeStreams: number;
  averageBitrate: number;
  codecDistribution: Record<string, number>;
  resolutionDistribution: Record<string, number>;
  qualityMetrics: {
    excellent: number;
    good: number;
    fair: number;
    poor: number;
  };
}

@Injectable()
export class CameraAnalyticsService {
  private readonly logger = new Logger(CameraAnalyticsService.name);

  constructor(
    private readonly deviceService: DeviceService,
    private readonly streamProfileService: StreamProfileService,
    private readonly healthCheckService: HealthCheckService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async getDeviceAnalytics(deviceId: string): Promise<DeviceAnalytics> {
    this.logger.debug(`Getting analytics for device: ${deviceId}`);

    const device = await this.deviceService.findOne(deviceId);
    const streamProfiles = await this.streamProfileService.findByDevice(deviceId);
    const healthChecks = await this.healthCheckService.findByDevice(deviceId, 30); // Last 30 days

    // 업타임 계산 (마지막 30일 기준)
    const uptime = this.calculateUptime(healthChecks);

    // 평균 응답시간 계산
    const averageResponseTime = this.calculateAverageResponseTime(healthChecks);

    // 헬스 스코어 계산
    const healthScore = this.calculateHealthScore(healthChecks, streamProfiles);

    // 스트림 품질 평가
    const streamQuality = this.evaluateStreamQuality(streamProfiles, healthChecks);

    // 마지막 유지보수 날짜
    const lastMaintenance = await this.getLastMaintenanceDate(deviceId);

    // 유지보수 필요 여부
    const maintenanceDue = this.isMaintenanceDue(lastMaintenance, healthScore);

    // 성능 트렌드 분석
    const performanceTrend = await this.analyzePerformanceTrend(deviceId, healthChecks);

    return {
      deviceId,
      uptime,
      averageResponseTime,
      healthScore,
      streamQuality,
      lastMaintenance,
      maintenanceDue,
      performanceTrend,
    };
  }

  async getSystemAnalytics(partnerId?: string): Promise<SystemAnalytics> {
    this.logger.debug(`Getting system analytics for partner: ${partnerId}`);

    const devices = await this.deviceService.findAll({ partner_id: partnerId, page: 1, pageSize: 1000, sortDir: 'desc', includeTotal: false });
    
    let totalDevices = devices.length;
    let onlineDevices = 0;
    let offlineDevices = 0;
    let totalUptime = 0;
    let totalHealthScore = 0;

    const modelPerformance: Record<string, { count: number; totalHealthScore: number }> = {};
    const performanceIssues: Array<{
      deviceId: string;
      issue: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      recommendation: string;
    }> = [];

    for (const device of devices) {
      const analytics = await this.getDeviceAnalytics(device.id);
      
      // 상태별 카운트
      if (analytics.uptime > 95) {
        onlineDevices++;
      } else {
        offlineDevices++;
      }

      totalUptime += analytics.uptime;
      totalHealthScore += analytics.healthScore;

      // 모델별 성능 추적
      if (!modelPerformance[device.modelCode]) {
        modelPerformance[device.modelCode] = { count: 0, totalHealthScore: 0 };
      }
      modelPerformance[device.modelCode].count++;
      modelPerformance[device.modelCode].totalHealthScore += analytics.healthScore;

      // 성능 이슈 감지
      if (analytics.healthScore < 70) {
        performanceIssues.push({
          deviceId: device.id,
          issue: this.getDeviceIssue(analytics),
          severity: this.getSeverityLevel(analytics.healthScore),
          recommendation: this.getRecommendation(analytics),
        });
      }
    }

    // 상위 성능 모델 계산
    const topPerformingModels = Object.entries(modelPerformance)
      .map(([modelCode, data]) => ({
        modelCode,
        count: data.count,
        averageHealthScore: data.totalHealthScore / data.count,
      }))
      .sort((a, b) => b.averageHealthScore - a.averageHealthScore)
      .slice(0, 5);

    return {
      totalDevices,
      onlineDevices,
      offlineDevices,
      averageUptime: totalDevices > 0 ? totalUptime / totalDevices : 0,
      systemHealthScore: totalDevices > 0 ? totalHealthScore / totalDevices : 0,
      topPerformingModels,
      performanceIssues,
    };
  }

  async getStreamAnalytics(partnerId?: string): Promise<StreamAnalytics> {
    this.logger.debug(`Getting stream analytics for partner: ${partnerId}`);

    const devices = await this.deviceService.findAll({ partner_id: partnerId, page: 1, pageSize: 1000, sortDir: 'desc', includeTotal: false });
    
    let totalStreams = 0;
    let activeStreams = 0;
    let totalBitrate = 0;
    const codecDistribution: Record<string, number> = {};
    const resolutionDistribution: Record<string, number> = {};
    const qualityMetrics = { excellent: 0, good: 0, fair: 0, poor: 0 };

    for (const device of devices) {
      const streamProfiles = await this.streamProfileService.findByDevice(device.id);
      const healthChecks = await this.healthCheckService.getLatestByDevice(device.id);

      totalStreams += streamProfiles.length;
      
      if (healthChecks?.isHealthy) {
        activeStreams += streamProfiles.length;
      }

      for (const profile of streamProfiles) {
        totalBitrate += profile.bitrate;

        // 코덱 분포
        codecDistribution[profile.codec] = (codecDistribution[profile.codec] || 0) + 1;

        // 해상도 분포
        resolutionDistribution[profile.resolution] = (resolutionDistribution[profile.resolution] || 0) + 1;

        // 품질 메트릭
        const quality = this.evaluateStreamQuality([profile], healthChecks ? [healthChecks] : []);
        qualityMetrics[quality]++;
      }
    }

    return {
      totalStreams,
      activeStreams,
      averageBitrate: totalStreams > 0 ? totalBitrate / totalStreams : 0,
      codecDistribution,
      resolutionDistribution,
      qualityMetrics,
    };
  }

  async getPerformancePredictions(deviceId: string): Promise<{
    predictedUptime: number;
    maintenanceRecommendation: string;
    riskLevel: 'low' | 'medium' | 'high';
    predictedIssues: string[];
  }> {
    this.logger.debug(`Getting performance predictions for device: ${deviceId}`);

    const analytics = await this.getDeviceAnalytics(deviceId);
    const healthChecks = await this.healthCheckService.findByDevice(deviceId, 90); // Last 90 days

    // 트렌드 분석을 통한 예측
    const trend = this.analyzeTrend(healthChecks.map(h => ({ date: h.checkedAt, value: h.responseTime })));
    
    // 예측된 업타임 (현재 트렌드 기반)
    const predictedUptime = Math.max(0, Math.min(100, analytics.uptime + trend.slope * 30));

    // 유지보수 권장사항
    const maintenanceRecommendation = this.generateMaintenanceRecommendation(analytics, trend);

    // 위험 레벨 계산
    const riskLevel = this.calculateRiskLevel(analytics, predictedUptime);

    // 예측된 이슈들
    const predictedIssues = this.predictIssues(analytics, trend);

    return {
      predictedUptime,
      maintenanceRecommendation,
      riskLevel,
      predictedIssues,
    };
  }

  private calculateUptime(healthChecks: any[]): number {
    if (healthChecks.length === 0) return 0;

    const totalChecks = healthChecks.length;
    const successfulChecks = healthChecks.filter(h => h.isHealthy).length;

    return Math.round((successfulChecks / totalChecks) * 100 * 100) / 100;
  }

  private calculateAverageResponseTime(healthChecks: any[]): number {
    if (healthChecks.length === 0) return 0;

    const totalResponseTime = healthChecks.reduce((sum, h) => sum + (h.responseTime || 0), 0);
    return Math.round((totalResponseTime / healthChecks.length) * 100) / 100;
  }

  private calculateHealthScore(healthChecks: any[], streamProfiles: any[]): number {
    let score = 100;

    // 업타임 점수 (40%)
    const uptime = this.calculateUptime(healthChecks);
    score -= (100 - uptime) * 0.4;

    // 응답시간 점수 (30%)
    const avgResponseTime = this.calculateAverageResponseTime(healthChecks);
    if (avgResponseTime > 1000) score -= 30;
    else if (avgResponseTime > 500) score -= 20;
    else if (avgResponseTime > 200) score -= 10;

    // 스트림 프로필 점수 (20%)
    if (streamProfiles.length === 0) score -= 20;
    else if (streamProfiles.length < 2) score -= 10;

    // 최근 에러 점수 (10%)
    const recentErrors = healthChecks.filter(h => !h.isHealthy && h.createdAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length;
    score -= Math.min(recentErrors * 2, 10);

    return Math.max(0, Math.min(100, Math.round(score * 100) / 100));
  }

  private evaluateStreamQuality(streamProfiles: any[], healthChecks: any[]): 'excellent' | 'good' | 'fair' | 'poor' {
    if (streamProfiles.length === 0) return 'poor';

    const avgResponseTime = this.calculateAverageResponseTime(healthChecks);
    const hasMainProfile = streamProfiles.some(p => p.role === 'main');
    const hasSubProfile = streamProfiles.some(p => p.role === 'sub1');

    if (avgResponseTime < 200 && hasMainProfile && hasSubProfile) return 'excellent';
    if (avgResponseTime < 500 && hasMainProfile) return 'good';
    if (avgResponseTime < 1000) return 'fair';
    return 'poor';
  }

  private async getLastMaintenanceDate(deviceId: string): Promise<Date> {
    const auditLogs = await this.auditLogService.findByDevice(deviceId, 'MAINTENANCE');
    if (auditLogs.length === 0) {
      // 디바이스 생성일을 마지막 유지보수일로 간주
      const device = await this.deviceService.findOne(deviceId);
      return device.createdAt;
    }
    return auditLogs[0].createdAt;
  }

  private isMaintenanceDue(lastMaintenance: Date, healthScore: number): boolean {
    const daysSinceMaintenance = (Date.now() - lastMaintenance.getTime()) / (1000 * 60 * 60 * 24);
    
    // 헬스 스코어가 낮으면 더 자주 유지보수 필요
    const maintenanceInterval = healthScore > 90 ? 90 : healthScore > 70 ? 60 : 30;
    
    return daysSinceMaintenance > maintenanceInterval;
  }

  private async analyzePerformanceTrend(deviceId: string, healthChecks: any[]): Promise<'improving' | 'stable' | 'declining'> {
    if (healthChecks.length < 7) return 'stable';

    // 최근 7일과 그 이전 7일 비교
    const recent = healthChecks.slice(0, 7);
    const previous = healthChecks.slice(7, 14);

    const recentAvg = this.calculateAverageResponseTime(recent);
    const previousAvg = this.calculateAverageResponseTime(previous);

    const improvement = ((previousAvg - recentAvg) / previousAvg) * 100;

    if (improvement > 10) return 'improving';
    if (improvement < -10) return 'declining';
    return 'stable';
  }

  private getDeviceIssue(analytics: DeviceAnalytics): string {
    if (analytics.averageResponseTime > 1000) return 'High response time';
    if (analytics.uptime < 90) return 'Poor uptime';
    if (analytics.streamQuality === 'poor') return 'Poor stream quality';
    if (analytics.maintenanceDue) return 'Maintenance overdue';
    return 'General performance issues';
  }

  private getSeverityLevel(healthScore: number): 'low' | 'medium' | 'high' | 'critical' {
    if (healthScore < 30) return 'critical';
    if (healthScore < 50) return 'high';
    if (healthScore < 70) return 'medium';
    return 'low';
  }

  private getRecommendation(analytics: DeviceAnalytics): string {
    if (analytics.maintenanceDue) return 'Schedule immediate maintenance';
    if (analytics.averageResponseTime > 1000) return 'Check network connectivity and device performance';
    if (analytics.uptime < 90) return 'Investigate frequent disconnections';
    if (analytics.streamQuality === 'poor') return 'Review stream profile settings and network bandwidth';
    return 'Monitor device performance and consider preventive maintenance';
  }

  private analyzeTrend(data: Array<{ date: Date; value: number }>): { slope: number; r2: number } {
    if (data.length < 2) return { slope: 0, r2: 0 };

    // 간단한 선형 회귀 분석
    const n = data.length;
    const x = data.map((_, i) => i);
    const y = data.map(d => d.value);

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // R² 계산
    const yMean = sumY / n;
    const ssRes = y.reduce((sum, yi, i) => sum + Math.pow(yi - (slope * x[i] + intercept), 2), 0);
    const ssTot = y.reduce((sum, yi) => sum + Math.pow(yi - yMean, 2), 0);
    const r2 = 1 - (ssRes / ssTot);

    return { slope, r2 };
  }

  private generateMaintenanceRecommendation(analytics: DeviceAnalytics, trend: { slope: number; r2: number }): string {
    const recommendations = [];

    if (analytics.maintenanceDue) {
      recommendations.push('Immediate maintenance required');
    }

    if (trend.slope > 0) {
      recommendations.push('Performance is declining, schedule maintenance within 2 weeks');
    }

    if (analytics.healthScore < 70) {
      recommendations.push('Device health is poor, investigate and repair');
    }

    if (analytics.streamQuality === 'poor') {
      recommendations.push('Stream quality issues detected, check network and configuration');
    }

    return recommendations.length > 0 ? recommendations.join('; ') : 'Device is performing well, continue regular monitoring';
  }

  private calculateRiskLevel(analytics: DeviceAnalytics, predictedUptime: number): 'low' | 'medium' | 'high' {
    let riskScore = 0;

    if (predictedUptime < 80) riskScore += 3;
    else if (predictedUptime < 90) riskScore += 2;
    else if (predictedUptime < 95) riskScore += 1;

    if (analytics.healthScore < 50) riskScore += 3;
    else if (analytics.healthScore < 70) riskScore += 2;
    else if (analytics.healthScore < 85) riskScore += 1;

    if (analytics.maintenanceDue) riskScore += 2;

    if (riskScore >= 5) return 'high';
    if (riskScore >= 3) return 'medium';
    return 'low';
  }

  private predictIssues(analytics: DeviceAnalytics, trend: { slope: number; r2: number }): string[] {
    const issues = [];

    if (trend.slope > 0 && trend.r2 > 0.7) {
      issues.push('Response time is increasing and may cause performance issues');
    }

    if (analytics.healthScore < 70) {
      issues.push('Device health is declining and may fail soon');
    }

    if (analytics.maintenanceDue) {
      issues.push('Maintenance is overdue and may cause unexpected failures');
    }

    if (analytics.uptime < 95) {
      issues.push('Frequent disconnections may indicate hardware or network issues');
    }

    return issues;
  }
}
