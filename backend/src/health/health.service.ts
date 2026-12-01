import { Injectable } from '@nestjs/common';
import { formatUtcIso } from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { HealthCheckResponse } from './interfaces/health-response.interface';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthCheckResponse> {
    const timestamp = formatUtcIso(new Date());

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        api: 'up',
        database: 'up',
        timestamp,
      };
    } catch {
      return {
        status: 'error',
        api: 'up',
        database: 'down',
        timestamp,
      };
    }
  }
}
