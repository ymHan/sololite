import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SdkGenerationOptions {
  language: string;
  packageName: string;
  version: string;
}

@Injectable()
export class SdkGenerationService {
  // eslint-disable-next-line no-unused-vars
  constructor(private readonly configService: ConfigService) {}

  async generateSdk(options: SdkGenerationOptions): Promise<Buffer> {
    const { language, packageName, version } = options;

    switch (language.toLowerCase()) {
      case 'typescript':
        return this.generateTypeScriptSdk(packageName, version);
      case 'javascript':
        return this.generateJavaScriptSdk(packageName, version);
      case 'python':
        return this.generatePythonSdk(packageName, version);
      case 'java':
        return this.generateJavaSdk(packageName, version);
      default:
        throw new Error(`Unsupported language: ${language}`);
    }
  }

  private async generateTypeScriptSdk(packageName: string, version: string): Promise<Buffer> {
    // Simple implementation - return a JSON response with SDK info
    const sdkInfo = {
      name: packageName,
      version: version,
      language: 'typescript',
      description: 'TypeScript SDK for SoloLite API',
      files: {
        'package.json': {
          name: packageName,
          version: version,
          description: 'TypeScript SDK for SoloLite API',
          main: 'dist/index.js',
          types: 'dist/index.d.ts',
          scripts: {
            build: 'tsc',
            test: 'jest',
            lint: 'eslint src/**/*.ts',
            'lint:fix': 'eslint src/**/*.ts --fix',
          },
          dependencies: {
            axios: '^1.6.0',
          },
          devDependencies: {
            '@types/node': '^20.0.0',
            typescript: '^5.0.0',
            jest: '^29.0.0',
            '@types/jest': '^29.0.0',
            eslint: '^8.0.0',
            '@typescript-eslint/eslint-plugin': '^6.0.0',
            '@typescript-eslint/parser': '^6.0.0',
          },
          keywords: ['sololite', 'api', 'sdk', 'typescript'],
          author: 'SoloLite Team',
          license: 'MIT',
          repository: {
            type: 'git',
            url: 'https://github.com/sololite/sololite-api-client-ts.git',
          },
        },
        'README.md': this.generateTypeScriptReadme(packageName, version),
        'src/index.ts': this.generateTypeScriptIndex(),
        'src/client.ts': this.generateTypeScriptClient(),
        'src/types.ts': this.generateTypeScriptTypes(),
        'src/services/auth.service.ts': this.generateTypeScriptAuthService(),
        'src/services/camera.service.ts': this.generateTypeScriptCameraService(),
        'src/services/file.service.ts': this.generateTypeScriptFileService(),
      },
    };

    return Buffer.from(JSON.stringify(sdkInfo, null, 2));
  }

  // eslint-disable-next-line no-unused-vars
  private generateTypeScriptReadme(packageName: string, _version: string): string {
    return `# ${packageName}

TypeScript SDK for SoloLite API

## Installation

\`\`\`bash
npm install ${packageName}
\`\`\`

## Usage

\`\`\`typescript
import { SoloLiteClient } from '${packageName}';

// Initialize client
const client = new SoloLiteClient({
  baseUrl: 'https://api.aisportstv.co.kr',
  apiKey: 'your-api-key' // or use JWT token
});

// Authentication
const authResult = await client.auth.login({
  email: 'user@example.com',
  password: 'password123'
});

// Use authenticated client
const cameraModels = await client.camera.getModels();
console.log(cameraModels);
\`\`\`

## API Reference

### Authentication

\`\`\`typescript
// Login
const result = await client.auth.login({
  email: 'user@example.com',
  password: 'password123'
});

// Register
const user = await client.auth.register({
  email: 'user@example.com',
  password: 'password123',
  name: '홍길동'
});

// Refresh token
const newTokens = await client.auth.refresh({
  refreshToken: 'your-refresh-token'
});
\`\`\`

### Camera Management

\`\`\`typescript
// Get camera models
const models = await client.camera.getModels();

// Create camera model
const model = await client.camera.createModel({
  name: 'Camera Model A',
  manufacturer: 'Company A',
  modelNumber: 'CMA-001'
});

// Get camera devices
const devices = await client.camera.getDevices();
\`\`\`

### File Upload

\`\`\`typescript
// Upload file
const file = new File(['content'], 'test.txt');
const result = await client.file.upload(file, {
  description: 'Test file'
});

// Get file info
const fileInfo = await client.file.getInfo('file-id');
\`\`\`

## Configuration

\`\`\`typescript
const client = new SoloLiteClient({
  baseUrl: 'https://api.aisportstv.co.kr',
  apiKey: 'your-api-key',
  timeout: 30000,
  retries: 3
});
\`\`\`

## Error Handling

\`\`\`typescript
try {
  const result = await client.camera.getModels();
} catch (error) {
  if (error instanceof SoloLiteError) {
    console.error('API Error:', error.message);
    console.error('Error Code:', error.code);
    console.error('Status Code:', error.status);
  }
}
\`\`\`

## License

MIT
`;
  }

  private generateTypeScriptIndex(): string {
    return `export { SoloLiteClient } from './client';
export { SoloLiteError } from './client';
export * from './types';
export * from './services/auth.service';
export * from './services/camera.service';
export * from './services/file.service';
`;
  }

  private generateTypeScriptClient(): string {
    return `import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { AuthService } from './services/auth.service';
import { CameraService } from './services/camera.service';
import { FileService } from './services/file.service';

export interface SoloLiteClientConfig {
  baseUrl: string;
  apiKey?: string;
  jwtToken?: string;
  timeout?: number;
  retries?: number;
}

export class SoloLiteError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public details?: any
  ) {
    super(message);
    this.name = 'SoloLiteError';
  }
}

export class SoloLiteClient {
  private axios: AxiosInstance;
  public auth: AuthService;
  public camera: CameraService;
  public file: FileService;

  constructor(config: SoloLiteClientConfig) {
    this.axios = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey && { 'X-API-Key': config.apiKey }),
        ...(config.jwtToken && { 'Authorization': \`Bearer \${config.jwtToken}\` })
      }
    });

    // Add request interceptor
    this.axios.interceptors.request.use(
      (config) => {
        // Add JWT token if available
        const token = this.getJwtToken();
        if (token) {
          config.headers.Authorization = \`Bearer \${token}\`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor
    this.axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response) {
          const { data, status } = error.response;
          throw new SoloLiteError(
            data.error || 'API Error',
            data.errorCode || 'UNKNOWN_ERROR',
            status,
            data.details
          );
        }
        throw new SoloLiteError(
          error.message || 'Network Error',
          'NETWORK_ERROR',
          0
        );
      }
    );

    // Initialize services
    this.auth = new AuthService(this.axios);
    this.camera = new CameraService(this.axios);
    this.file = new FileService(this.axios);
  }

  setJwtToken(token: string): void {
    this.axios.defaults.headers.Authorization = \`Bearer \${token}\`;
  }

  getJwtToken(): string | null {
    const authHeader = this.axios.defaults.headers.Authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return null;
  }

  setApiKey(apiKey: string): void {
    this.axios.defaults.headers['X-API-Key'] = apiKey;
  }

  async request<T = any>(config: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.axios.request(config);
    return response.data;
  }
}
`;
  }

  private generateTypeScriptTypes(): string {
    return `// Common types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  timestamp: string;
  requestId?: string;
}

export interface ErrorResponse {
  success: false;
  error: string;
  errorCode: string;
  timestamp: string;
  requestId?: string;
  details?: any;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
  phone?: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  issuedAt: string;
}

export interface UserInfo {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  status: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface LoginResponse extends ApiResponse {
  tokens: TokenResponse;
  user: UserInfo;
}

// Camera types
export interface CameraModel {
  id: string;
  name: string;
  manufacturer: string;
  modelNumber: string;
  description?: string;
  specifications?: {
    resolution?: string;
    frameRate?: number;
    connectivity?: string[];
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateCameraModelRequest {
  name: string;
  manufacturer: string;
  modelNumber: string;
  description?: string;
  specifications?: {
    resolution?: string;
    frameRate?: number;
    connectivity?: string[];
  };
}

export interface CameraDevice {
  id: string;
  name: string;
  modelId: string;
  ipAddress: string;
  port: number;
  username: string;
  location?: string;
  description?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCameraDeviceRequest {
  name: string;
  modelId: string;
  ipAddress: string;
  port: number;
  username: string;
  password: string;
  location?: string;
  description?: string;
}

// File types
export interface FileInfo {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
  url: string;
  description?: string;
  category?: string;
  uploadedAt: string;
}

export interface UploadFileRequest {
  file: File;
  description?: string;
  category?: string;
}

// Partner types
export interface Partner {
  id: string;
  name: string;
  email: string;
  description?: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  businessType?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePartnerRequest {
  name: string;
  email: string;
  description?: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  businessType?: string;
}

// Health types
export interface HealthCheck {
  status: 'ok' | 'error' | 'warning';
  service: string;
  version: string;
  timestamp: string;
  details?: any;
}
`;
  }

  private generateTypeScriptAuthService(): string {
    return `import { AxiosInstance } from 'axios';
import { LoginRequest, RegisterRequest, LoginResponse, TokenResponse, UserInfo } from '../types';

export class AuthService {
  constructor(private axios: AxiosInstance) {}

  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.axios.post('/api/auth/login', credentials);
    return response.data;
  }

  async register(userData: RegisterRequest): Promise<any> {
    const response = await this.axios.post('/api/auth/register', userData);
    return response.data;
  }

  async refresh(refreshToken: string): Promise<{ tokens: TokenResponse }> {
    const response = await this.axios.post('/api/auth/refresh', { refreshToken });
    return response.data;
  }

  async createApiKey(apiKeyData: {
    name: string;
    description?: string;
    permissions?: string[];
    expiresAt?: string;
  }): Promise<any> {
    const response = await this.axios.post('/api/auth/api-keys', apiKeyData);
    return response.data;
  }

  async getApiKeys(): Promise<any> {
    const response = await this.axios.get('/api/auth/api-keys');
    return response.data;
  }
}
`;
  }

  private generateTypeScriptCameraService(): string {
    return `import { AxiosInstance } from 'axios';
import { CameraModel, CreateCameraModelRequest, CameraDevice, CreateCameraDeviceRequest } from '../types';

export class CameraService {
  constructor(private axios: AxiosInstance) {}

  async getModels(): Promise<CameraModel[]> {
    const response = await this.axios.get('/api/camera/models');
    return response.data.data || response.data;
  }

  async createModel(modelData: CreateCameraModelRequest): Promise<CameraModel> {
    const response = await this.axios.post('/api/camera/models', modelData);
    return response.data.data || response.data;
  }

  async getModel(id: string): Promise<CameraModel> {
    const response = await this.axios.get(\`/api/camera/models/\${id}\`);
    return response.data.data || response.data;
  }

  async updateModel(id: string, modelData: Partial<CreateCameraModelRequest>): Promise<CameraModel> {
    const response = await this.axios.put(\`/api/camera/models/\${id}\`, modelData);
    return response.data.data || response.data;
  }

  async deleteModel(id: string): Promise<void> {
    await this.axios.delete(\`/api/camera/models/\${id}\`);
  }

  async getDevices(): Promise<CameraDevice[]> {
    const response = await this.axios.get('/api/camera/devices');
    return response.data.data || response.data;
  }

  async createDevice(deviceData: CreateCameraDeviceRequest): Promise<CameraDevice> {
    const response = await this.axios.post('/api/camera/devices', deviceData);
    return response.data.data || response.data;
  }

  async getDevice(id: string): Promise<CameraDevice> {
    const response = await this.axios.get(\`/api/camera/devices/\${id}\`);
    return response.data.data || response.data;
  }

  async updateDevice(id: string, deviceData: Partial<CreateCameraDeviceRequest>): Promise<CameraDevice> {
    const response = await this.axios.put(\`/api/camera/devices/\${id}\`, deviceData);
    return response.data.data || response.data;
  }

  async deleteDevice(id: string): Promise<void> {
    await this.axios.delete(\`/api/camera/devices/\${id}\`);
  }
}
`;
  }

  private generateTypeScriptFileService(): string {
    return `import { AxiosInstance } from 'axios';
import { FileInfo, UploadFileRequest } from '../types';

export class FileService {
  constructor(private axios: AxiosInstance) {}

  async upload(file: File, options?: { description?: string; category?: string }): Promise<FileInfo> {
    const formData = new FormData();
    formData.append('file', file);
    
    if (options?.description) {
      formData.append('description', options.description);
    }
    
    if (options?.category) {
      formData.append('category', options.category);
    }

    const response = await this.axios.post('/api/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    return response.data.data || response.data;
  }

  async getInfo(id: string): Promise<FileInfo> {
    const response = await this.axios.get(\`/api/files/\${id}\`);
    return response.data.data || response.data;
  }

  async getList(params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
  }): Promise<{ data: FileInfo[]; meta: any }> {
    const response = await this.axios.get('/api/files', { params });
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await this.axios.delete(\`/api/files/\${id}\`);
  }

  async download(id: string): Promise<Blob> {
    const response = await this.axios.get(\`/api/files/\${id}/download\`, {
      responseType: 'blob'
    });
    return response.data;
  }
}
`;
  }

  private async generateJavaScriptSdk(packageName: string, version: string): Promise<Buffer> {
    const sdkInfo = {
      name: packageName,
      version: version,
      language: 'javascript',
      description: 'JavaScript SDK for SoloLite API',
      files: {
        'package.json': {
          name: packageName,
          version: version,
          description: 'JavaScript SDK for SoloLite API',
          main: 'dist/index.js',
          scripts: {
            build: 'babel src -d dist',
            test: 'jest',
            lint: 'eslint src/**/*.js',
          },
          dependencies: {
            axios: '^1.6.0',
          },
          devDependencies: {
            '@babel/cli': '^7.0.0',
            '@babel/core': '^7.0.0',
            '@babel/preset-env': '^7.0.0',
            jest: '^29.0.0',
            eslint: '^8.0.0',
          },
        },
        'README.md': this.generateJavaScriptReadme(packageName, version),
        'src/index.js': this.generateJavaScriptIndex(),
      },
    };

    return Buffer.from(JSON.stringify(sdkInfo, null, 2));
  }

  // eslint-disable-next-line no-unused-vars
  private generateJavaScriptReadme(packageName: string, _version: string): string {
    return `# ${packageName}

JavaScript SDK for SoloLite API

## Installation

\`\`\`bash
npm install ${packageName}
\`\`\`

## Usage

\`\`\`javascript
const { SoloLiteClient } = require('${packageName}');

// Initialize client
const client = new SoloLiteClient({
  baseUrl: 'https://api.aisportstv.co.kr',
  apiKey: 'your-api-key'
});

// Authentication
const authResult = await client.auth.login({
  email: 'user@example.com',
  password: 'password123'
});

// Use authenticated client
const cameraModels = await client.camera.getModels();
console.log(cameraModels);
\`\`\`

## License

MIT
`;
  }

  private generateJavaScriptIndex(): string {
    return `const axios = require('axios');

class SoloLiteError extends Error {
  constructor(message, code, status, details) {
    super(message);
    this.name = 'SoloLiteError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

class SoloLiteClient {
  constructor(config) {
    this.axios = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey && { 'X-API-Key': config.apiKey }),
        ...(config.jwtToken && { 'Authorization': \`Bearer \${config.jwtToken}\` })
      }
    });

    // Initialize services
    this.auth = new AuthService(this.axios);
    this.camera = new CameraService(this.axios);
    this.file = new FileService(this.axios);
  }
}

module.exports = { SoloLiteClient, SoloLiteError };
`;
  }

  private async generatePythonSdk(packageName: string, version: string): Promise<Buffer> {
    const sdkInfo = {
      name: packageName,
      version: version,
      language: 'python',
      description: 'Python SDK for SoloLite API',
      files: {
        'setup.py': this.generatePythonSetup(packageName, version),
        'README.md': this.generatePythonReadme(packageName, version),
        'sololite_client/__init__.py': this.generatePythonInit(),
        'sololite_client/client.py': this.generatePythonClient(),
      },
    };

    return Buffer.from(JSON.stringify(sdkInfo, null, 2));
  }

  private generatePythonSetup(packageName: string, version: string): string {
    return `from setuptools import setup, find_packages

with open("README.md", "r", encoding="utf-8") as fh:
    long_description = fh.read()

setup(
    name="${packageName}",
    version="${version}",
    author="SoloLite Team",
    author_email="support@sololite.com",
    description="Python SDK for SoloLite API",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/sololite/sololite-api-client-py",
    packages=find_packages(),
    classifiers=[
        "Development Status :: 4 - Beta",
        "Intended Audience :: Developers",
        "License :: OSI Approved :: MIT License",
        "Operating System :: OS Independent",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.8",
        "Programming Language :: Python :: 3.9",
        "Programming Language :: Python :: 3.10",
        "Programming Language :: Python :: 3.11",
    ],
    python_requires=">=3.8",
    install_requires=[
        "requests>=2.28.0",
        "urllib3>=1.26.0",
    ],
    extras_require={
        "dev": [
            "pytest>=7.0.0",
            "pytest-cov>=4.0.0",
            "black>=22.0.0",
            "flake8>=5.0.0",
            "mypy>=1.0.0",
        ],
    },
)
`;
  }

  // eslint-disable-next-line no-unused-vars
  private generatePythonReadme(packageName: string, _version: string): string {
    return `# ${packageName}

Python SDK for SoloLite API

## Installation

\`\`\`bash
pip install ${packageName}
\`\`\`

## Usage

\`\`\`python
from sololite_client import SoloLiteClient

# Initialize client
client = SoloLiteClient(
    base_url='https://api.aisportstv.co.kr',
    api_key='your-api-key'
)

# Authentication
auth_result = client.auth.login(
    email='user@example.com',
    password='password123'
)

# Use authenticated client
camera_models = client.camera.get_models()
print(camera_models)
\`\`\`

## License

MIT
`;
  }

  private generatePythonInit(): string {
    return `from .client import SoloLiteClient, SoloLiteError

__version__ = "1.0.0"
__all__ = ["SoloLiteClient", "SoloLiteError"]
`;
  }

  private generatePythonClient(): string {
    return `import requests
from typing import Optional, Dict, Any
from .auth_service import AuthService
from .camera_service import CameraService
from .file_service import FileService


class SoloLiteError(Exception):
    def __init__(self, message: str, code: str, status: int, details: Optional[Dict] = None):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status = status
        self.details = details


class SoloLiteClient:
    def __init__(
        self,
        base_url: str,
        api_key: Optional[str] = None,
        jwt_token: Optional[str] = None,
        timeout: int = 30
    ):
        self.base_url = base_url.rstrip('/')
        self.timeout = timeout
        
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'User-Agent': 'SoloLite-Python-SDK/1.0.0'
        })
        
        if api_key:
            self.session.headers['X-API-Key'] = api_key
        
        if jwt_token:
            self.session.headers['Authorization'] = f'Bearer {jwt_token}'
        
        # Initialize services
        self.auth = AuthService(self)
        self.camera = CameraService(self)
        self.file = FileService(self)
    
    def set_jwt_token(self, token: str) -> None:
        self.session.headers['Authorization'] = f'Bearer {token}'
    
    def get_jwt_token(self) -> Optional[str]:
        auth_header = self.session.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            return auth_header[7:]
        return None
    
    def set_api_key(self, api_key: str) -> None:
        self.session.headers['X-API-Key'] = api_key
    
    def request(
        self,
        method: str,
        endpoint: str,
        data: Optional[Dict] = None,
        params: Optional[Dict] = None,
        files: Optional[Dict] = None
    ) -> Dict[str, Any]:
        url = f"{self.base_url}{endpoint}"
        
        try:
            response = self.session.request(
                method=method,
                url=url,
                json=data,
                params=params,
                files=files,
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.HTTPError as e:
            try:
                error_data = e.response.json()
                raise SoloLiteError(
                    error_data.get('error', 'API Error'),
                    error_data.get('errorCode', 'UNKNOWN_ERROR'),
                    e.response.status_code,
                    error_data.get('details')
                )
            except ValueError:
                raise SoloLiteError(
                    e.response.text or 'HTTP Error',
                    'HTTP_ERROR',
                    e.response.status_code
                )
        except requests.exceptions.RequestException as e:
            raise SoloLiteError(
                str(e),
                'NETWORK_ERROR',
                0
            )
`;
  }

  private async generateJavaSdk(packageName: string, version: string): Promise<Buffer> {
    const sdkInfo = {
      name: packageName,
      version: version,
      language: 'java',
      description: 'Java SDK for SoloLite API',
      files: {
        'pom.xml': this.generateJavaPom(packageName, version),
        'README.md': this.generateJavaReadme(packageName, version),
      },
    };

    return Buffer.from(JSON.stringify(sdkInfo, null, 2));
  }

  private generateJavaPom(packageName: string, version: string): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <groupId>com.sololite</groupId>
    <artifactId>${packageName}</artifactId>
    <version>${version}</version>
    <packaging>jar</packaging>

    <name>SoloLite API Client</name>
    <description>Java SDK for SoloLite API</description>

    <properties>
        <maven.compiler.source>11</maven.compiler.source>
        <maven.compiler.target>11</maven.compiler.target>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    </properties>

    <dependencies>
        <dependency>
            <groupId>com.squareup.okhttp3</groupId>
            <artifactId>okhttp</artifactId>
            <version>4.12.0</version>
        </dependency>
        <dependency>
            <groupId>com.fasterxml.jackson.core</groupId>
            <artifactId>jackson-databind</artifactId>
            <version>2.16.0</version>
        </dependency>
        <dependency>
            <groupId>org.junit.jupiter</groupId>
            <artifactId>junit-jupiter</artifactId>
            <version>5.10.0</version>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-compiler-plugin</artifactId>
                <version>3.11.0</version>
                <configuration>
                    <source>11</source>
                    <target>11</target>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
`;
  }

  private generateJavaReadme(packageName: string, version: string): string {
    return `# ${packageName}

Java SDK for SoloLite API

## Installation

Add the following dependency to your \`pom.xml\`:

\`\`\`xml
<dependency>
    <groupId>com.sololite</groupId>
    <artifactId>${packageName}</artifactId>
    <version>${version}</version>
</dependency>
\`\`\`

## Usage

\`\`\`java
import com.sololite.client.SoloLiteClient;
import com.sololite.client.SoloLiteClientConfig;

// Initialize client
SoloLiteClientConfig config = SoloLiteClientConfig.builder()
    .baseUrl("https://api.aisportstv.co.kr")
    .apiKey("your-api-key")
    .build();

SoloLiteClient client = new SoloLiteClient(config);

// Authentication
LoginRequest loginRequest = LoginRequest.builder()
    .email("user@example.com")
    .password("password123")
    .build();

LoginResponse loginResponse = client.auth().login(loginRequest);

// Use authenticated client
List<CameraModel> cameraModels = client.camera().getModels();
\`\`\`

## License

MIT
`;
  }

  private generateGitignore(): string {
    return `# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Build outputs
dist/
build/
*.tsbuildinfo

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
logs
*.log

# Coverage
coverage/
.nyc_output/

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Microbundle cache
.rpt2_cache/
.rts2_cache_cjs/
.rts2_cache_es/
.rts2_cache_umd/

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# next.js build output
.next

# nuxt.js build output
.nuxt

# vuepress build output
.vuepress/dist

# Serverless directories
.serverless

# FuseBox cache
.fusebox/

# DynamoDB Local files
.dynamodb/
`;
  }

  private generateEslintConfig(): string {
    return `module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'eslint:recommended',
    '@typescript-eslint/recommended',
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-empty-function': 'off',
  },
  env: {
    node: true,
    es6: true,
  },
};
`;
  }
}
