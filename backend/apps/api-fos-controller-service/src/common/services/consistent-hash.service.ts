/**
 * 일관성 해시 + 가중치 분배 정책 서비스
 * 
 * 이 서비스는 일관성 해시 알고리즘과 가중치를 사용하여
 * 미디어 서버에 스트림을 분배하는 고급 로드 밸런싱을 제공합니다.
 * 
 * 주요 기능:
 * - 일관성 해시 링 구성
 * - 가중치 기반 가상 노드 생성
 * - 드레인 모드 및 쿨다운 지원
 * - 세션 스티키 보장
 * - 장애 시 콜드스위치
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';

/**
 * 해시 링 노드 정보
 */
export interface HashRingNode {
  /** 노드 ID (서버 ID 또는 워커 ID) */
  id: string;
  /** 노드 이름 */
  name: string;
  /** 노드 타입 (wowza, worker) */
  type: 'wowza' | 'worker';
  /** 가중치 (1-100) */
  weight: number;
  /** 가상 노드 수 */
  virtualNodes: number;
  /** 노드 상태 */
  status: 'healthy' | 'unhealthy' | 'draining' | 'cooldown' | 'offline';
  /** 현재 부하 점수 (0-100) */
  loadScore: number;
  /** 마지막 상태 업데이트 시간 */
  lastUpdate: string;
  /** 드레인 시작 시간 */
  drainStartTime?: string;
  /** 쿨다운 시작 시간 */
  cooldownStartTime?: string;
}

/**
 * 해시 링 위치 정보
 */
export interface HashRingPosition {
  /** 해시 값 (0-359) */
  hash: number;
  /** 노드 ID */
  nodeId: string;
  /** 가상 노드 인덱스 */
  virtualNodeIndex: number;
}

/**
 * 분배 결과
 */
export interface DistributionResult {
  /** 선택된 노드 ID */
  selectedNodeId: string;
  /** 선택된 노드 정보 */
  selectedNode: HashRingNode;
  /** 대체 노드 ID (장애 시) */
  fallbackNodeId?: string;
  /** 대체 노드 정보 */
  fallbackNode?: HashRingNode;
  /** 분배 전략 */
  strategy: 'primary' | 'fallback' | 'cold-switch';
  /** 세션 스티키 여부 */
  sticky: boolean;
  /** 해시 값 */
  hash: number;
}

@Injectable()
export class ConsistentHashService {
  private readonly logger = new Logger(ConsistentHashService.name);
  
  // ===== 해시 링 구성 =====
  private hashRing: HashRingPosition[] = [];
  private nodes: Map<string, HashRingNode> = new Map();
  private hashRingSize: number;
  private virtualNodeCount: number;
  private replicationFactor: number;
  
  // ===== 세션 관리 =====
  private sessionAssignments: Map<string, string> = new Map(); // sessionId -> nodeId
  private sessionStickyEnabled: boolean;
  private sessionReassignmentEnabled: boolean;
  private coldSwitchEnabled: boolean;

  constructor(private configService: ConfigService) {
    this.hashRingSize = this.configService.get<number>('environment.hashRingSize');
    this.virtualNodeCount = this.configService.get<number>('environment.virtualNodeCount');
    this.replicationFactor = this.configService.get<number>('environment.replicationFactor');
    this.sessionStickyEnabled = this.configService.get<boolean>('environment.sessionStickyEnabled');
    this.sessionReassignmentEnabled = this.configService.get<boolean>('environment.sessionReassignmentEnabled');
    this.coldSwitchEnabled = this.configService.get<boolean>('environment.coldSwitchEnabled');
  }

  /**
   * 해시 링 초기화
   * 
   * @param nodes 초기 노드 목록
   */
  initializeHashRing(nodes: HashRingNode[]): void {
    this.logger.log('Initializing consistent hash ring...');
    
    // 노드 맵 초기화
    this.nodes.clear();
    nodes.forEach(node => this.nodes.set(node.id, node));
    
    // 해시 링 재구성
    this.rebuildHashRing();
    
    this.logger.log(`Hash ring initialized with ${this.hashRing.length} positions and ${this.nodes.size} nodes`);
  }

  /**
   * 노드 추가
   * 
   * @param node 추가할 노드
   */
  addNode(node: HashRingNode): void {
    this.logger.log(`Adding node ${node.id} to hash ring`);
    
    this.nodes.set(node.id, node);
    this.rebuildHashRing();
    
    this.logger.log(`Node ${node.id} added successfully`);
  }

  /**
   * 노드 제거
   * 
   * @param nodeId 제거할 노드 ID
   */
  removeNode(nodeId: string): void {
    this.logger.log(`Removing node ${nodeId} from hash ring`);
    
    this.nodes.delete(nodeId);
    this.rebuildHashRing();
    
    // 해당 노드에 할당된 세션들 정리
    this.cleanupNodeSessions(nodeId);
    
    this.logger.log(`Node ${nodeId} removed successfully`);
  }

  /**
   * 노드 상태 업데이트
   * 
   * @param nodeId 노드 ID
   * @param updates 업데이트할 정보
   */
  updateNodeStatus(nodeId: string, updates: Partial<HashRingNode>): void {
    const node = this.nodes.get(nodeId);
    if (!node) {
      this.logger.warn(`Node ${nodeId} not found for status update`);
      return;
    }

    // 상태 변경 감지
    const statusChanged = node.status !== updates.status;
    const loadChanged = Math.abs(node.loadScore - (updates.loadScore || node.loadScore)) > 5;

    // 노드 정보 업데이트
    Object.assign(node, updates, { lastUpdate: new Date().toISOString() });

    // 상태가 크게 변경된 경우 해시 링 재구성
    if (statusChanged || loadChanged) {
      this.rebuildHashRing();
      this.logger.log(`Node ${nodeId} status updated: ${node.status}, load: ${node.loadScore}`);
    }
  }

  /**
   * 노드 드레인 모드 활성화
   * 
   * @param nodeId 노드 ID
   * @param drainDuration 드레인 지속 시간 (초)
   */
  enableDrainMode(nodeId: string, drainDuration: number = 300): void {
    const node = this.nodes.get(nodeId);
    if (!node) {
      this.logger.warn(`Node ${nodeId} not found for drain mode`);
      return;
    }

    node.status = 'draining';
    node.drainStartTime = new Date().toISOString();
    
    // 드레인 타이머 설정
    setTimeout(() => {
      this.disableDrainMode(nodeId);
    }, drainDuration * 1000);

    this.rebuildHashRing();
    this.logger.log(`Drain mode enabled for node ${nodeId} for ${drainDuration}s`);
  }

  /**
   * 노드 드레인 모드 비활성화
   * 
   * @param nodeId 노드 ID
   */
  disableDrainMode(nodeId: string): void {
    const node = this.nodes.get(nodeId);
    if (!node || node.status !== 'draining') return;

    node.status = 'healthy';
    delete node.drainStartTime;
    
    this.rebuildHashRing();
    this.logger.log(`Drain mode disabled for node ${nodeId}`);
  }

  /**
   * 노드 쿨다운 모드 활성화
   * 
   * @param nodeId 노드 ID
   * @param cooldownDuration 쿨다운 지속 시간 (초)
   */
  enableCooldownMode(nodeId: string, cooldownDuration: number = 300): void {
    const node = this.nodes.get(nodeId);
    if (!node) {
      this.logger.warn(`Node ${nodeId} not found for cooldown mode`);
      return;
    }

    node.status = 'cooldown';
    node.cooldownStartTime = new Date().toISOString();
    
    // 쿨다운 타이머 설정
    setTimeout(() => {
      this.disableCooldownMode(nodeId);
    }, cooldownDuration * 1000);

    this.rebuildHashRing();
    this.logger.log(`Cooldown mode enabled for node ${nodeId} for ${cooldownDuration}s`);
  }

  /**
   * 노드 쿨다운 모드 비활성화
   * 
   * @param nodeId 노드 ID
   */
  disableCooldownMode(nodeId: string): void {
    const node = this.nodes.get(nodeId);
    if (!node || node.status !== 'cooldown') return;

    node.status = 'healthy';
    delete node.cooldownStartTime;
    
    this.rebuildHashRing();
    this.logger.log(`Cooldown mode disabled for node ${nodeId}`);
  }

  /**
   * 스트림 분배
   * 
   * @param streamKey 스트림 키
   * @param sessionId 세션 ID (선택사항)
   * @param overlayEnabled 오버레이 사용 여부
   * @returns 분배 결과
   */
  distributeStream(streamKey: string, sessionId?: string, overlayEnabled: boolean = false): DistributionResult {
    // 세션 스티키 확인
    if (sessionId && this.sessionStickyEnabled) {
      const existingAssignment = this.sessionAssignments.get(sessionId);
      if (existingAssignment) {
        const existingNode = this.nodes.get(existingAssignment);
        if (existingNode && this.isNodeAvailable(existingNode)) {
          this.logger.debug(`Session ${sessionId} sticky to existing node ${existingAssignment}`);
          return {
            selectedNodeId: existingAssignment,
            selectedNode: existingNode,
            strategy: 'primary',
            sticky: true,
            hash: this.calculateHash(streamKey),
          };
        }
      }
    }

    // 오버레이 여부에 따른 노드 타입 필터링
    const targetType = overlayEnabled ? 'worker' : 'wowza';
    const availableNodes = Array.from(this.nodes.values())
      .filter(node => node.type === targetType && this.isNodeAvailable(node));

    if (availableNodes.length === 0) {
      throw new Error(`No available ${targetType} nodes for stream distribution`);
    }

    // 일관성 해시를 사용한 노드 선택
    const hash = this.calculateHash(streamKey);
    const selectedNode = this.selectNodeByHash(hash, availableNodes);
    
    if (!selectedNode) {
      throw new Error('Failed to select node using consistent hash');
    }

    // 세션 할당 저장
    if (sessionId) {
      this.sessionAssignments.set(sessionId, selectedNode.id);
    }

    // 대체 노드 선택 (리플리케이션 팩터 > 1인 경우)
    let fallbackNode: HashRingNode | undefined;
    if (this.replicationFactor > 1) {
      fallbackNode = this.selectFallbackNode(selectedNode, availableNodes);
    }

    this.logger.debug(`Stream ${streamKey} distributed to node ${selectedNode.id} (hash: ${hash})`);

    return {
      selectedNodeId: selectedNode.id,
      selectedNode,
      fallbackNodeId: fallbackNode?.id,
      fallbackNode,
      strategy: 'primary',
      sticky: false,
      hash,
    };
  }

  /**
   * 장애 시 콜드스위치
   * 
   * @param failedNodeId 장애 노드 ID
   * @param streamKey 스트림 키
   * @returns 대체 노드 정보
   */
  coldSwitch(failedNodeId: string, streamKey: string): DistributionResult | null {
    if (!this.coldSwitchEnabled) {
      this.logger.warn(`Cold switch not enabled for failed node ${failedNodeId}`);
      return null;
    }

    const failedNode = this.nodes.get(failedNodeId);
    if (!failedNode) {
      this.logger.warn(`Failed node ${failedNodeId} not found`);
      return null;
    }

    // 동일한 타입의 다른 노드 선택
    const availableNodes = Array.from(this.nodes.values())
      .filter(node => 
        node.id !== failedNodeId && 
        node.type === failedNode.type && 
        this.isNodeAvailable(node)
      );

    if (availableNodes.length === 0) {
      this.logger.error(`No available ${failedNode.type} nodes for cold switch`);
      return null;
    }

    // 부하가 가장 낮은 노드 선택
    const selectedNode = availableNodes.reduce((min, current) => 
      current.loadScore < min.loadScore ? current : min
    );

    this.logger.log(`Cold switch: ${failedNodeId} -> ${selectedNode.id} for stream ${streamKey}`);

    return {
      selectedNodeId: selectedNode.id,
      selectedNode,
      strategy: 'cold-switch',
      sticky: false,
      hash: this.calculateHash(streamKey),
    };
  }

  /**
   * 해시 링 정보 조회
   * 
   * @returns 해시 링 상태 정보
   */
  getHashRingInfo() {
    return {
      ringSize: this.hashRingSize,
      virtualNodeCount: this.virtualNodeCount,
      replicationFactor: this.replicationFactor,
      totalPositions: this.hashRing.length,
      totalNodes: this.nodes.size,
      nodes: Array.from(this.nodes.values()),
      distribution: this.getDistributionStats(),
    };
  }

  // ===== 내부 메서드 =====

  /**
   * 해시 링 재구성
   */
  private rebuildHashRing(): void {
    this.hashRing = [];
    
    for (const node of this.nodes.values()) {
      if (!this.isNodeAvailable(node)) continue;
      
      // 가중치에 따른 가상 노드 수 계산
      const virtualNodes = Math.max(1, Math.floor((node.weight / 100) * this.virtualNodeCount));
      
      for (let i = 0; i < virtualNodes; i++) {
        const virtualNodeKey = `${node.id}-${i}`;
        const hash = this.calculateHash(virtualNodeKey);
        
        this.hashRing.push({
          hash,
          nodeId: node.id,
          virtualNodeIndex: i,
        });
      }
    }

    // 해시 값으로 정렬
    this.hashRing.sort((a, b) => a.hash - b.hash);
    
    this.logger.debug(`Hash ring rebuilt with ${this.hashRing.length} positions`);
  }

  /**
   * 해시 값 계산
   * 
   * @param key 해시 키
   * @returns 해시 값 (0-359)
   */
  private calculateHash(key: string): number {
    const hash = createHash('md5').update(key).digest('hex');
    const decimal = parseInt(hash.substring(0, 8), 16);
    return decimal % this.hashRingSize;
  }

  /**
   * 해시를 사용한 노드 선택
   * 
   * @param hash 해시 값
   * @param availableNodes 사용 가능한 노드 목록
   * @returns 선택된 노드
   */
  private selectNodeByHash(hash: number, availableNodes: HashRingNode[]): HashRingNode | null {
    // 해시 링에서 해당 해시 값 이후의 첫 번째 노드 찾기
    let position = this.hashRing.find(p => p.hash >= hash);
    
    // 링의 끝에 도달한 경우 처음부터 다시 찾기
    if (!position) {
      position = this.hashRing[0];
    }

    // 사용 가능한 노드인지 확인
    if (position && availableNodes.some(n => n.id === position.nodeId)) {
      return this.nodes.get(position.nodeId) || null;
    }

    // 다음 사용 가능한 노드 찾기
    const startIndex = this.hashRing.findIndex(p => p.hash >= hash);
    for (let i = 0; i < this.hashRing.length; i++) {
      const index = (startIndex + i) % this.hashRing.length;
      const pos = this.hashRing[index];
      if (availableNodes.some(n => n.id === pos.nodeId)) {
        return this.nodes.get(pos.nodeId) || null;
      }
    }

    return null;
  }

  /**
   * 대체 노드 선택
   * 
   * @param primaryNode 주 노드
   * @param availableNodes 사용 가능한 노드 목록
   * @returns 대체 노드
   */
  private selectFallbackNode(primaryNode: HashRingNode, availableNodes: HashRingNode[]): HashRingNode | null {
    const otherNodes = availableNodes.filter(n => n.id !== primaryNode.id);
    if (otherNodes.length === 0) return null;

    // 부하가 가장 낮은 노드 선택
    return otherNodes.reduce((min, current) => 
      current.loadScore < min.loadScore ? current : min
    );
  }

  /**
   * 노드 사용 가능 여부 확인
   * 
   * @param node 노드
   * @returns 사용 가능 여부
   */
  private isNodeAvailable(node: HashRingNode): boolean {
    return node.status === 'healthy' && node.loadScore < 90;
  }

  /**
   * 노드 세션 정리
   * 
   * @param nodeId 노드 ID
   */
  private cleanupNodeSessions(nodeId: string): void {
    for (const [sessionId, assignedNodeId] of this.sessionAssignments.entries()) {
      if (assignedNodeId === nodeId) {
        this.sessionAssignments.delete(sessionId);
      }
    }
  }

  /**
   * 분배 통계 조회
   * 
   * @returns 분배 통계
   */
  private getDistributionStats() {
    const stats = new Map<string, { count: number; loadScore: number }>();
    
    for (const node of this.nodes.values()) {
      stats.set(node.id, { count: 0, loadScore: node.loadScore });
    }

    // 세션 할당 수 계산
    for (const assignedNodeId of this.sessionAssignments.values()) {
      const stat = stats.get(assignedNodeId);
      if (stat) {
        stat.count++;
      }
    }

    return Array.from(stats.entries()).map(([nodeId, stat]) => ({
      nodeId,
      assignedSessions: stat.count,
      loadScore: stat.loadScore,
    }));
  }
}
