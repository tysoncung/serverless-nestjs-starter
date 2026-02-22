import { envSchema, type Environment } from './environment.schema';

let _environment: Environment | undefined;

export function getEnvironment(): Environment {
  if (!_environment) {
    _environment = envSchema.parse(process.env);
  }
  return _environment;
}
