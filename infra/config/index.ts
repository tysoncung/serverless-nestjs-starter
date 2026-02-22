import type { Deployment } from '../../src/libs/environment/environment.schema';

export interface StageConfig {
  /** AWS account IDs allowed to invoke the API (IAM auth) */
  sourceAccountIds: string[];
  /** VPC ID to attach Lambda to (leave empty to skip VPC) */
  vpcId: string;
  /** Security group ID for the Lambda (required if vpcId is set) */
  securityGroupId: string;
  /** Lambda memory in MB */
  memorySize: number;
  /** CORS allowed origins (empty array = CORS disabled) */
  corsOrigins: string[];
}

const configs: Record<Deployment, StageConfig> = {
  dev: {
    sourceAccountIds: ['123456789012'],
    vpcId: '',
    securityGroupId: '',
    memorySize: 1024,
    corsOrigins: ['http://localhost:3000'],
  },
  staging: {
    sourceAccountIds: ['123456789012'],
    vpcId: '',
    securityGroupId: '',
    memorySize: 1024,
    corsOrigins: [],
  },
  prod: {
    sourceAccountIds: ['123456789012', '210987654321'],
    vpcId: '',
    securityGroupId: '',
    memorySize: 1024,
    corsOrigins: [],
  },
};

export function getStageConfig(deployment: Deployment): StageConfig {
  return configs[deployment];
}
