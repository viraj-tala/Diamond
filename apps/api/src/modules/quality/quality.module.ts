import { Module } from "@nestjs/common";
import { TraceabilityModule } from "../traceability/traceability.module";
import { QualityController } from "./quality.controller";
import { QualityService } from "./quality.service";

@Module({
  imports: [TraceabilityModule],
  controllers: [QualityController],
  providers: [QualityService],
  exports: [QualityService],
})
export class QualityModule {}
