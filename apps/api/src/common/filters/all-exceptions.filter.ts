import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from "@nestjs/common";
import type { Response } from "express";

/**
 * Normalize every error into `{ error: string }` so the frontend can rely on a
 * single shape (matches the old Next.js route responses).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("ExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      let message: string;
      if (typeof body === "string") {
        message = body;
      } else {
        const raw =
          (body as { message?: unknown }).message ?? (body as { error?: unknown }).error;
        message = Array.isArray(raw) ? String(raw[0]) : String(raw ?? "Error");
      }
      res.status(status).json({ error: message });
      return;
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    res.status(500).json({ error: "Internal server error" });
  }
}
