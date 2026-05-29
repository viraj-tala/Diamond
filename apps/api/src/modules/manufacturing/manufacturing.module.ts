import { Module } from "@nestjs/common";
import { TraceabilityModule } from "../traceability/traceability.module";
import { StonesController } from "./stones.controller";
import { StonesService } from "./stones.service";

@Module({
  imports: [TraceabilityModule],
  controllers: [StonesController],
  providers: [StonesService],
  exports: [StonesService],
})
export class ManufacturingModule {}
