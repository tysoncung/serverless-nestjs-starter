# Serverless NestJS Starter Kit

Production-ready AWS serverless API using **NestJS + Fastify + Lambda + API Gateway**, deployed with **AWS CDK**.

## Architecture

```
Client
  │
  ▼
API Gateway (Regional, IAM Auth, Throttled)
  │
  ▼
AWS Lambda (Node.js 22, Fastify Adapter)
  │
  ▼
NestJS Application
  ├── /health        → Health check
  ├── /examples      → Example CRUD (in-memory)
  └── /api-docs      → Swagger UI
```

**Key design decisions:**
- **Fastify** over Express — faster cold starts, lower memory footprint
- **`aws-lambda-fastify`** — lightweight proxy, no Express compatibility layer needed
- **Cached server pattern** — NestJS bootstraps once per Lambda container, reused across invocations
- **IAM auth** on API Gateway — no API keys to manage, cross-account access via resource policy
- **Zod validation** — environment variables validated at CDK deploy time (fail fast)

## Quick Start

### Local Development

```bash
npm install
npm run dev
# Server: http://localhost:3000
# Swagger: http://localhost:3000/api-docs
```

### Deploy to AWS

```bash
# Configure AWS credentials first
export CDK_DEPLOY_ACCOUNT=123456789012
export CDK_DEPLOY_REGION=us-east-1

# Deploy to dev
npm run deploy:dev

# Deploy to production
npm run deploy:prod
```

### Run Tests

```bash
npm test
npm run test:coverage
```

## Project Structure

```
├── infra/
│   ├── app-stack.ts          # CDK stack: API GW + Lambda
│   ├── main.ts               # CDK app entry point
│   └── config/               # Per-environment configuration
├── src/
│   ├── app/
│   │   ├── modules/
│   │   │   ├── app.module.ts   # Root module
│   │   │   ├── health/         # GET /health
│   │   │   └── example/        # CRUD /examples
│   │   └── server.ts           # Lambda handler (Fastify + middy)
│   ├── libs/
│   │   ├── environment/        # Zod-validated env config
│   │   ├── logger.ts           # AWS Powertools Logger
│   │   └── constants.ts        # Service name, shared constants
│   └── main.ts                 # Local dev entry point
├── cdk.json
├── package.json
└── vitest.config.ts
```

## Configuration

### Environment Variables

Validated at deploy time via Zod (`src/libs/environment/environment.schema.ts`):

| Variable     | Values                    | Description           |
|-------------|---------------------------|-----------------------|
| `deployment` | `dev`, `staging`, `prod`  | Deployment stage      |
| `NODE_ENV`   | `development`, `production` | Node environment    |

Add new variables to the schema — they'll be type-safe everywhere and validated before deploy.

### Stage Configuration

Edit `infra/config/index.ts` to customize per-environment:

- **`sourceAccountIds`** — AWS accounts allowed to invoke the API
- **`vpcId`** / **`securityGroupId`** — VPC attachment (leave empty to skip)
- **`memorySize`** — Lambda memory (default: 1024 MB)
- **`corsOrigins`** — Allowed CORS origins (empty = CORS disabled)

## Cold Start Optimization

This starter is optimized for minimal cold starts:

1. **Cached server pattern** — NestJS app bootstraps once, reused across invocations
2. **Fastify** — ~40% faster bootstrap than Express
3. **esbuild bundling** — CDK uses esbuild with minification and tree-shaking
4. **1024 MB memory** — good balance of cost vs CPU allocation (Lambda scales CPU with memory)
5. **Source maps** — enabled via `NODE_OPTIONS` for debugging without bundling overhead

### Tips to Reduce Cold Starts Further

- **Increase memory** to 1536–2048 MB if cold starts are >2s (more memory = more CPU = faster init)
- **Use provisioned concurrency** for latency-critical endpoints
- **Minimize imports** — lazy-load heavy dependencies in route handlers
- **Avoid VPC** unless you need it (adds 1–10s to cold starts; see below)
- **Use SnapStart** if/when available for Node.js (currently Java only)

## VPC vs Non-VPC

### Use VPC When:
- Lambda needs access to **RDS, ElastiCache, or other VPC resources**
- Compliance requires **private networking**
- You need **VPC endpoints** for AWS services

### Skip VPC When:
- Lambda only calls **public APIs or DynamoDB**
- You want the **fastest cold starts** possible
- You're building a **prototype or MVP**

### How to Enable VPC

1. Set `vpcId` and `securityGroupId` in `infra/config/index.ts`
2. Ensure your VPC has **NAT Gateways** (Lambda in private subnet needs internet access)
3. Deploy — CDK will attach Lambda to private subnets automatically

**Cold start impact:** VPC attachment adds ~1–6s to cold starts due to ENI provisioning. AWS has improved this significantly with Hyperplane, but it's still measurable.

## API Gateway Configuration

- **Auth:** IAM authentication with cross-account resource policy
- **Throttling:** 100 requests/second sustained, 200 burst
- **Endpoint:** Regional (use Edge for global distribution)
- **Logging:** CloudWatch access logs + execution logs
- **Tracing:** X-Ray enabled

## Adding New Modules

```bash
# Create a new module directory
mkdir -p src/app/modules/my-feature

# Create controller, service, module, DTOs
# Then register in src/app/modules/app.module.ts
```

Follow the `example/` module as a template.

## License

MIT
