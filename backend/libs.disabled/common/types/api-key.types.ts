export interface ApiKeyInfo {
  id: string;
  partnerId: string;
  apiKey: string;
  description?: string;
  status: 'active' | 'inactive' | 'revoked';
  allowedIps?: string[];
  allowedDomains?: string[];
  usageCount: number;
  lastUsedAt?: Date;
  createdAt: Date;
  expiredAt?: Date;
}

export interface ApiKeyValidationResult {
  isValid: boolean;
  apiKeyInfo?: ApiKeyInfo;
  error?: string;
}
