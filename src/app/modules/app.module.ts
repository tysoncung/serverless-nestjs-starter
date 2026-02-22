import { Module } from '@nestjs/common';

import { HealthModule } from './health/health.module';
import { ExampleModule } from './example/example.module';

@Module({
  imports: [HealthModule, ExampleModule],
})
export class AppModule {}
