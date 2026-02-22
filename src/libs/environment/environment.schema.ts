import { z } from 'zod';

const deployment = ['dev', 'staging', 'prod'] as const;
const nodeEnvironment = ['development', 'production'] as const;

export const envSchema = z.object({
  deployment: z.enum(deployment),
  NODE_ENV: z.enum(nodeEnvironment),
});

export type Environment = z.infer<typeof envSchema>;
export type Deployment = (typeof deployment)[number];
