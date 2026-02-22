import { Logger } from '@aws-lambda-powertools/logger';

import { SERVICE_NAME } from './constants';

const logger = new Logger({ serviceName: SERVICE_NAME });

export default logger;
