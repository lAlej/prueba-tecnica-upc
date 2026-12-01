import { HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthService & HealthController', () => {
  let service: HealthService;
  let controller: HealthController;
  let prismaMock: { $queryRaw: jest.Mock };

  beforeEach(() => {
    prismaMock = {
      $queryRaw: jest.fn(),
    };
    service = new HealthService(prismaMock as unknown as PrismaService);
    controller = new HealthController(service);
  });

  it('returns 200 with status ok and database up when PostgreSQL responds', async () => {
    prismaMock.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    const statusMock = jest.fn();
    const res = { status: statusMock } as unknown as Response;

    const result = await controller.check(res);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.OK);
    expect(result.status).toBe('ok');
    expect(result.api).toBe('up');
    expect(result.database).toBe('up');
    expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  });

  it('returns 503 preserving full HealthCheckResponse payload when PostgreSQL is unreachable', async () => {
    prismaMock.$queryRaw.mockRejectedValue(new Error('Connection refused'));
    const statusMock = jest.fn();
    const res = { status: statusMock } as unknown as Response;

    const result = await controller.check(res);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.status).toBe('error');
    expect(result.api).toBe('up');
    expect(result.database).toBe('down');
  });
});
