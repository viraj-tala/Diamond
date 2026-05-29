import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import type { ZodSchema } from "zod";

/**
 * Validate a handler argument against a Zod schema (shared with the frontend).
 * Usage: `@Body(new ZodValidationPipe(createStoneSchema)) dto: CreateStoneInput`
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const first = result.error.issues[0];
      const path = first?.path?.length ? `${first.path.join(".")}: ` : "";
      throw new BadRequestException(`${path}${first?.message ?? "Invalid input"}`);
    }
    return result.data;
  }
}
