const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

// Mock Auth Service
class MockAuthService {
  constructor() {
    this.users = [
      {
        id: 'user-123',
        email: 'admin@sololite.com',
        name: 'admin',
        roles: ['admin', 'super-admin'],
        permissions: ['read', 'write', 'delete'],
      }
    ];
  }

  async Login(call, callback) {
    const { email, password, mfa_code, ip_address, user_agent, device_fingerprint } = call.request;
    
    console.log(`Auth login attempt: ${email}`);
    console.log('Request data:', call.request);
    
    // 간단한 인증 체크
    if (email === 'admin@sololite.com' && password === 'admin123!') {
      const user = this.users[0];
      
      const response = {
        accessToken: 'mock-access-token-' + Date.now(),
        refreshToken: 'mock-refresh-token-' + Date.now(),
        expiresIn: 3600,
        user: user,
        sessionId: 'session-' + Date.now(),
      };
      
      console.log('Sending response:', response);
      callback(null, response);
    } else {
      const errorResponse = {
        success: false,
        error: 'Invalid credentials'
      };
      console.log('Sending error response:', errorResponse);
      callback(null, errorResponse);
    }
  }

  async RefreshToken(call, callback) {
    const { refresh_token } = call.request;
    
    console.log(`Token refresh attempt`);
    
    const response = {
      accessToken: 'new-mock-access-token-' + Date.now(),
      refreshToken: 'new-mock-refresh-token-' + Date.now(),
      expiresIn: 3600,
    };
    
    callback(null, response);
  }

  async CreateUser(call, callback) {
    const { partner_id, email, password, display_name, is_system, role_ids } = call.request;
    
    console.log(`Create user: ${email}`);
    
    const newUser = {
      id: 'user-' + Date.now(),
      email: email,
      display_name: display_name,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    
    callback(null, newUser);
  }
}

// gRPC 서버 시작
function startServer() {
  const PROTO_PATH = './libs/proto/auth-service/auth.proto';
  
  const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true
  });

  const authProto = grpc.loadPackageDefinition(packageDefinition).auth;
  
  const server = new grpc.Server();
  const mockService = new MockAuthService();
  
  server.addService(authProto.AuthService.service, {
    Login: mockService.Login.bind(mockService),
    RefreshToken: mockService.RefreshToken.bind(mockService),
    CreateUser: mockService.CreateUser.bind(mockService)
  });
  
  const port = process.env.AUTH_GRPC_PORT || '50051';
  server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) {
      console.error('Failed to start Auth server:', err);
      return;
    }
    console.log(`Mock Auth service running on port ${port}`);
    server.start();
  });
}

startServer();
