#!/bin/bash

# 모든 API 서비스를 중지하는 스크립트 (로컬 개발용)

set -e  # 오류 발생시 스크립트 종료

echo "🛑 SoliLite API 서비스들을 중지합니다..."
echo ""

# 현재 디렉토리를 backend로 변경
cd "$(dirname "$0")"

# PID 파일을 통한 정확한 프로세스 중지
if [ -d ".pids" ]; then
    echo "📋 PID 파일을 통한 서비스 중지 중..."
    
    for pid_file in .pids/*.pid; do
        if [ -f "$pid_file" ]; then
            service_name=$(basename "$pid_file" .pid)
            pid=$(cat "$pid_file")
            
            if kill -0 "$pid" 2>/dev/null; then
                echo "🛑 $service_name 서비스 중지 중... (PID: $pid)"
                kill "$pid" 2>/dev/null || true
                sleep 1
                
                # 강제 종료가 필요한 경우
                if kill -0 "$pid" 2>/dev/null; then
                    echo "⚡ $service_name 강제 종료 중... (PID: $pid)"
                    kill -9 "$pid" 2>/dev/null || true
                fi
            else
                echo "ℹ️  $service_name: 이미 종료됨 (PID: $pid)"
            fi
        fi
    done
    
    # PID 파일 삭제
    rm -rf .pids
fi

# Nx 서비스들을 모두 중지 (백업 방법)
echo "🧹 Nx 서비스 프로세스 정리 중..."
pkill -f "nx serve api-gateway" 2>/dev/null || true
pkill -f "nx serve api-auth" 2>/dev/null || true
pkill -f "nx serve api-admin" 2>/dev/null || true
pkill -f "nx serve api-camera" 2>/dev/null || true
pkill -f "nx serve api-partner" 2>/dev/null || true
pkill -f "nx serve api-wza-monitor" 2>/dev/null || true
pkill -f "nx serve api-bullmq" 2>/dev/null || true
pkill -f "nx serve api-media-router" 2>/dev/null || true

# Node.js 프로세스도 중지
echo "🧹 남은 Node.js 프로세스 정리 중..."
pkill -f "node.*nx" 2>/dev/null || true

# 특정 포트를 사용하는 프로세스 중지
echo "🔌 포트별 프로세스 정리 중..."
for port in 3000 3001 3002 3003 3004 3005 3006 3007 50051 50052 50053 50054 50055 50056 50057; do
    pid=$(lsof -ti:$port 2>/dev/null || true)
    if [ ! -z "$pid" ]; then
        echo "🛑 포트 $port 사용 프로세스 중지 중... (PID: $pid)"
        kill "$pid" 2>/dev/null || true
        sleep 1
        if kill -0 "$pid" 2>/dev/null; then
            kill -9 "$pid" 2>/dev/null || true
        fi
    fi
done

echo ""
echo "⏳ 프로세스 정리 완료 대기 중..."
sleep 2

echo ""
echo "✅ 모든 서비스가 중지되었습니다!"
echo ""

# 포트 사용 확인
echo "🔍 포트 사용 상태 확인:"
echo "   HTTP 포트 (3000-3007):"
netstat -tlnp 2>/dev/null | grep -E ":(300[0-7])" || echo "     모든 HTTP 포트가 해제되었습니다."

echo "   gRPC 포트 (50051-50057):"
netstat -tlnp 2>/dev/null | grep -E ":(5005[1-7])" || echo "     모든 gRPC 포트가 해제되었습니다."

echo ""
echo "🧹 로그 파일 정리 (선택사항):"
echo "   로그를 삭제하려면: rm -rf logs/*.log"
echo ""

# 로그 디렉토리 상태 확인
if [ -d "logs" ]; then
    log_count=$(ls logs/*.log 2>/dev/null | wc -l)
    if [ "$log_count" -gt 0 ]; then
        echo "📝 현재 로그 파일 ($log_count개):"
        ls -la logs/*.log 2>/dev/null | awk '{print "   " $9 " (" $5 " bytes)"}' || true
    fi
fi

echo ""
echo "🎉 모든 정리 작업이 완료되었습니다!"