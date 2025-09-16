import { Logger } from '@nestjs/common';

export class ErrorUtil {
  static logAndThrow(logger: Logger, message: string, error: unknown, context?: any): never {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;

    logger.error(message, {
      error: errorMessage,
      stack: errorStack,
      context,
    });

    throw error instanceof Error ? error : new Error(errorMessage);
  }

  static handleServiceError(
    logger: Logger,
    serviceName: string,
    operation: string,
    error: unknown,
    context?: any,
  ): never {
    const message = `Service error in ${serviceName}.${operation}`;
    return this.logAndThrow(logger, message, error, context);
  }

  static handleValidationError(
    logger: Logger,
    field: string,
    value: any,
    expectedType: string,
  ): never {
    const message = `Validation error: ${field} should be ${expectedType}, got ${typeof value}`;
    const error = new Error(message);
    logger.warn(message, { field, value, expectedType });
    throw error;
  }

  static handleTimeoutError(logger: Logger, serviceName: string, timeout: number): never {
    const message = `Timeout error: ${serviceName} exceeded ${timeout}ms`;
    const error = new Error(message);
    logger.error(message, { serviceName, timeout });
    throw error;
  }

  static handleRateLimitError(logger: Logger, partnerId: string, action: string): never {
    const message = `Rate limit exceeded for partner ${partnerId} on action ${action}`;
    const error = new Error(message);
    logger.warn(message, { partnerId, action });
    throw error;
  }

  static handleNodeSelectionError(logger: Logger, partnerId: string, reason: string): never {
    const message = `Node selection failed for partner ${partnerId}: ${reason}`;
    const error = new Error(message);
    logger.error(message, { partnerId, reason });
    throw error;
  }
}
