import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateEnv } from "./config/env.validation";
import { DatabaseModule } from "./database/database.module";
import { AuthModule } from "./modules/auth/auth.module";
import { EventsModule } from "./modules/events/events.module";
import { TraceabilityModule } from "./modules/traceability/traceability.module";
import { ManufacturingModule } from "./modules/manufacturing/manufacturing.module";
import { ScanningModule } from "./modules/scanning/scanning.module";
import { YieldModule } from "./modules/yield/yield.module";
import { WorkersModule } from "./modules/workers/workers.module";
import { PricingModule } from "./modules/pricing/pricing.module";
import { QualityModule } from "./modules/quality/quality.module";
import { InventoryModule } from "./modules/inventory/inventory.module";
import { JobWorkModule } from "./modules/jobwork/jobwork.module";
import { DevicesModule } from "./modules/devices/devices.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      // apps/api/.env first, then the monorepo root .env as fallback.
      envFilePath: [".env", "../../.env"],
    }),
    DatabaseModule,
    EventsModule,
    AuthModule,
    TraceabilityModule,
    ManufacturingModule,
    ScanningModule,
    YieldModule,
    WorkersModule,
    PricingModule,
    QualityModule,
    InventoryModule,
    JobWorkModule,
    DevicesModule,
    DashboardModule,
  ],
})
export class AppModule {}
