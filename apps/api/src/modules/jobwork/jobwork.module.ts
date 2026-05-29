import { Module } from "@nestjs/common";
import { TraceabilityModule } from "../traceability/traceability.module";
import { JobWorkController } from "./jobwork.controller";
import { JobWorkService } from "./jobwork.service";

@Module({
  imports: [TraceabilityModule],
  controllers: [JobWorkController],
  providers: [JobWorkService],
  exports: [JobWorkService],
})
export class JobWorkModule {}
