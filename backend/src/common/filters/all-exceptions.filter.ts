import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { Request, Response } from 'express';
import { formatUtcIso } from '../utils/date.util';

interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string | string[];
  requestId: string;
  timestamp: string;
  path: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = randomUUID();
    const timestamp = formatUtcIso(new Date());
    const path = request?.url ?? '';

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      let message: string | string[] = exception.message;
      let error = HttpStatus[statusCode] ?? 'Error';

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resObj = exceptionResponse as Record<string, unknown>;
        if (typeof resObj.message === 'string' || Array.isArray(resObj.message)) {
          message = resObj.message as string | string[];
        }
        if (typeof resObj.error === 'string') {
          error = resObj.error;
        }
      }

      const body: ErrorResponseBody = {
        statusCode,
        error,
        message,
        requestId,
        timestamp,
        path,
      };
      response.status(statusCode).json(body);
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        const body: ErrorResponseBody = {
          statusCode: HttpStatus.CONFLICT,
          error: 'Conflict',
          message: 'Ya existe un registro con el mismo valor único.',
          requestId,
          timestamp,
          path,
        };
        response.status(HttpStatus.CONFLICT).json(body);
        return;
      }

      if (exception.code === 'P2025') {
        const body: ErrorResponseBody = {
          statusCode: HttpStatus.NOT_FOUND,
          error: 'Not Found',
          message: 'El registro solicitado no existe.',
          requestId,
          timestamp,
          path,
        };
        response.status(HttpStatus.NOT_FOUND).json(body);
        return;
      }
    }

    // Errores inesperados: detalle técnico únicamente en logs del servidor
    this.logger.error(
      `[${requestId}] Unhandled exception on ${request?.method ?? 'UNKNOWN'} ${path}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    const body: ErrorResponseBody = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Ocurrió un error interno inesperado. Intenta nuevamente más tarde.',
      requestId,
      timestamp,
      path,
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}
