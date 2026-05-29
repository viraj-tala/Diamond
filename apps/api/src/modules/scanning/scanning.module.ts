import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ManufacturingModule } from "../manufacturing/manufacturing.module";
import { ScanController } from "./scan.controller";
import { ScanService } from "./scan.service";
import { ScanAuthGuard } from "./scan-auth.guard";

@Module({
  imports: [AuthModule, ManufacturingModule],
  controllers: [ScanController],
  providers: [ScanService, ScanAuthGuard],
})
export class ScanningModule {}
