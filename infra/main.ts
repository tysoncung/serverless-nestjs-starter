import { App } from 'aws-cdk-lib';

import type { Deployment } from '../src/libs/environment/environment.schema';
import { SERVICE_NAME } from '../src/libs/constants';
import { AppStack } from './app-stack';

const app = new App();

const deployment = app.node.tryGetContext('deployment') as Deployment;

if (!deployment) {
  throw new Error('Missing required context: -c deployment=dev|staging|prod');
}

const stackProps = {
  env: {
    account: process.env.CDK_DEPLOY_ACCOUNT || process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEPLOY_REGION || process.env.CDK_DEFAULT_REGION,
  },
};

new AppStack(app, `${SERVICE_NAME}-${deployment}`, stackProps, deployment);

app.synth();
