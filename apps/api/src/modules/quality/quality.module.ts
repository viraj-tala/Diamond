import { Module } from "@nestjs/common";
import { TraceabilityModule } from "../traceability/traceability.module";
import { QualityController } from "./quality.controller";
import { QualityService } from "./quality.service";
import { VisionService } from "./vision.service";

@Module({
  imports: [TraceabilityModule],
  controllers: [QualityController],
  providers: [QualityService, VisionService],
  exports: [QualityService],
})
export class QualityModule {}
