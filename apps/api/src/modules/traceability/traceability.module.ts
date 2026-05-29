import { Module } from "@nestjs/common";
import { TraceService } from "./trace.service";
import { TraceabilityController } from "./traceability.controller";

@Module({
  controllers: [TraceabilityController],
  providers: [TraceService],
  exports: [TraceService],
})
export class TraceabilityModule {}
