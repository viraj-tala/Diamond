import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import {
  createDeviceSchema,
  type CreateDeviceInput,
  type CreateDeviceResponse,
  type DeviceListResponse,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { DevicesService } from "./devices.service";

@Controller("devices")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("OWNER") // ADMIN is always allowed by RolesGuard
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  @Get()
  list(): Promise<DeviceListResponse> {
    return this.devices.list();
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createDeviceSchema)) body: CreateDeviceInput,
  ): Promise<CreateDeviceResponse> {
    return this.devices.create(body);
  }

  @Post(":id/revoke")
  revoke(@Param("id") id: string) {
    return this.devices.revoke(id);
  }
}
