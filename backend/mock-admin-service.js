const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

// Mock Admin Service
class MockAdminService {
  constructor() {
    this.admins = [
      {
        id: 'admin-123',
        email: 'admin@aisportstv.co.kr',
        display_name: '시스템 관리자',
        status: 'active',
        is_super_admin: true,
        created_at: new Date().toISOString(),
      }
    ];
  }

  async LoginAdmin(call, callback) {
    const { email, password, mfa_code, ip_address, user_agent, device_fingerprint } = call.request;
    
    console.log(`Login attempt: ${email}`);
    
    // 간단한 인증 체크
    if (email === 'admin@aisportstv.co.kr' && password === 'admin123!') {
      const admin = this.admins[0];
      
      const response = {
        success: true,
        admin: admin,
        session: {
          id: 'session-123',
          admin_id: admin.id,
          created_at: new Date().toISOString(),
          last_seen_at: new Date().toISOString(),
          user_agent: user_agent,
          ip_address: ip_address,
        },
        message: 'Login successful'
      };
      
      callback(null, response);
    } else {
      callback(null, {
        success: false,
        message: 'Invalid credentials'
      });
    }
  }
}

// gRPC 서버 시작
function startServer() {
  const PROTO_PATH = './libs/proto/admin-service/admin.proto';
  
  const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true
  });

  const adminProto = grpc.loadPackageDefinition(packageDefinition).admin;
  
  const server = new grpc.Server();
  const mockService = new MockAdminService();
  
  server.addService(adminProto.AdminService.service, {
    LoginAdmin: mockService.LoginAdmin.bind(mockService)
  });
  
  const port = process.env.ADMIN_GRPC_PORT || '50052';
  server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) {
      console.error('Failed to start server:', err);
      return;
    }
    console.log(`Mock Admin service running on port ${port}`);
    server.start();
  });
}

startServer();
