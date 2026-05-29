import { Body, Controller, HttpCode, Post, Req, UseGuards } from "@nestjs/common";
import { scanSchema, type ScanInput, type ScanResponse } from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ScanAuthGuard } from "./scan-auth.guard";
import { ScanService, type ScanContext } from "./scan.service";

@Controller("scan")
@UseGuards(ScanAuthGuard)
export class ScanController {
  constructor(private readonly scanService: ScanService) {}

  @Post()
  @HttpCode(200)
  scan(
    @Body(new ZodValidationPipe(scanSchema)) body: ScanInput,
    @Req() req: ScanContext,
  ): Promise<ScanResponse> {
    return this.scanService.scan(body, { device: req.device, user: req.user });
  }
}
