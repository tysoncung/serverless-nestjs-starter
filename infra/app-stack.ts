import * as cdk from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigateway';
import { LogGroupLogDestination, MethodLoggingLevel } from 'aws-cdk-lib/aws-apigateway';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import { join } from 'path';

import { SERVICE_NAME } from '../src/libs/constants';

interface AppStackContext {
  vpcId?: string;
  sourceAccountIds?: string;
  subnetIds?: string[];
  securityGroupId?: string;
}

export class AppStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const deployment = this.node.tryGetContext('deployment') as string;
    const config = (this.node.tryGetContext(deployment) ?? {}) as AppStackContext;

    const resourceName = (name: string) => `${SERVICE_NAME}-${deployment}-${name}`;

    // Log group for API Gateway access logs
    const apiLogGroup = new LogGroup(this, resourceName('api-logs'), {
      logGroupName: `/aws/apigateway/${resourceName('api')}`,
      retention: RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Lambda function
    const lambdaProps: Record<string, unknown> = {
      functionName: resourceName('server'),
      entry: join(__dirname, '../src/app/server.ts'),
      handler: 'handler',
      runtime: Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(29),
      bundling: {
        minify: true,
        sourceMap: true,
        externalModules: [
          '@nestjs/microservices',
          '@nestjs/websockets',
          'cache-manager',
          'fsevents',
        ],
      },
      environment: {
        NODE_ENV: 'production',
        deployment,
        NODE_OPTIONS: '--enable-source-maps',
      },
    };

    // Conditionally add VPC configuration
    if (config.vpcId) {
      const vpc = ec2.Vpc.fromLookup(this, 'vpc', { vpcId: config.vpcId });
      const subnets = config.subnetIds
        ? config.subnetIds.map((subnetId, i) =>
            ec2.Subnet.fromSubnetId(this, `subnet-${i}`, subnetId),
          )
        : undefined;

      Object.assign(lambdaProps, {
        vpc,
        vpcSubnets: subnets ? { subnets } : { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      });

      if (config.securityGroupId) {
        const sg = ec2.SecurityGroup.fromSecurityGroupId(this, 'sg', config.securityGroupId);
        Object.assign(lambdaProps, { securityGroups: [sg] });
      }
    }

    const serverLambda = new NodejsFunction(this, resourceName('server'), lambdaProps as any);

    // API Gateway
    const api = new apigw.RestApi(this, resourceName('api'), {
      restApiName: resourceName('api'),
      description: `${SERVICE_NAME} API (${deployment})`,
      deployOptions: {
        stageName: deployment,
        loggingLevel: MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
        tracingEnabled: true,
        throttlingRateLimit: 100,
        throttlingBurstLimit: 200,
        accessLogDestination: new LogGroupLogDestination(apiLogGroup),
      },
      endpointConfiguration: {
        types: [apigw.EndpointType.REGIONAL],
      },
      defaultMethodOptions: {
        authorizationType: apigw.AuthorizationType.IAM,
      },
    });

    // Proxy all requests to Lambda
    const proxyResource = api.root.addProxy({
      defaultIntegration: new apigw.LambdaIntegration(serverLambda),
      anyMethod: true,
    });

    // Also handle root path
    api.root.addMethod('ANY', new apigw.LambdaIntegration(serverLambda));

    // Cross-account access policy
    if (config.sourceAccountIds) {
      const accountIds = config.sourceAccountIds.split(',').map((id) => id.trim());
      api.addToResourcePolicy(
        new iam.PolicyStatement({
          effect: iam.Effect.ALLOW,
          actions: ['execute-api:Invoke'],
          resources: [api.arnForExecuteApi('*')],
          principals: accountIds.map((accountId) => new iam.AccountPrincipal(accountId)),
        }),
      );
    }

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'LambdaFunctionName', {
      value: serverLambda.functionName,
      description: 'Lambda function name',
    });
  }
}
