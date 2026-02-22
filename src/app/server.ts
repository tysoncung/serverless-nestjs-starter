import { injectLambdaContext } from '@aws-lambda-powertools/logger/middleware';
import { Tracer } from '@aws-lambda-powertools/tracer';
import { captureLambdaHandler } from '@aws-lambda-powertools/tracer/middleware';
import middy from '@middy/core';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import awsLambdaFastify from 'aws-lambda-fastify';
import type { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';

import { SERVICE_NAME } from '../libs/constants';
import logger from '../libs/logger';
import { AppModule } from './modules/app.module';

let cachedProxy: ReturnType<typeof awsLambdaFastify> | undefined;

const tracer = new Tracer({ serviceName: `${SERVICE_NAME}-server` });

const lambdaHandler = async (
  event: APIGatewayProxyEvent,
  context: Context,
): Promise<APIGatewayProxyResult> => {
  logger.info('Lambda invocation started');

  if (!cachedProxy) {
    logger.info('No cached server found — creating new application instance');

    const fastifyAdapter = new FastifyAdapter();
    const nestApp = await NestFactory.create<NestFastifyApplication>(AppModule, fastifyAdapter, {
      logger: false,
    });

    nestApp.enableCors();
    nestApp.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await nestApp.init();
    await nestApp.getHttpAdapter().getInstance().ready();

    cachedProxy = awsLambdaFastify(nestApp.getHttpAdapter().getInstance());
  }

  return cachedProxy(event, context);
};

export const handler = middy(lambdaHandler)
  .use(injectLambdaContext(logger))
  .use(captureLambdaHandler(tracer));
