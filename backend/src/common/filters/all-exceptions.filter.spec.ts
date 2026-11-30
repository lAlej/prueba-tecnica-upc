import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;
  let mockHost: ArgumentsHost;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    mockHost = {
      switchToHttp: () => ({
        getResponse: () => ({ status: mockStatus }),
        getRequest: () => ({ url: '/products', method: 'POST' }),
      }),
    } as unknown as ArgumentsHost;
  });

  it('returns safe generic 500 response without leaking technical details', () => {
    const loggerSpy = jest
      .spyOn(filter['logger'], 'error')
      .mockImplementation(() => undefined);

    filter.catch(new Error('SELECT * FROM users failed: secret_sql_detail'), mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const payload = mockJson.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.statusCode).toBe(500);
    expect(payload.requestId).toBeDefined();
    expect(String(payload.message)).not.toContain('secret_sql_detail');
    expect(loggerSpy).toHaveBeenCalledTimes(1);
  });

  it('preserves HttpException status and validation messages', () => {
    filter.catch(
      new BadRequestException(['upcCode es obligatorio']),
      mockHost,
    );

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    const payload = mockJson.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.message).toEqual(['upcCode es obligatorio']);
  });

  it('maps Prisma P2002 unique constraint error to 409 Conflict', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      { code: 'P2002', clientVersion: '6.19.0' },
    );

    filter.catch(prismaError, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.CONFLICT);
  });

  it('maps Prisma P2025 not found error to 404 Not Found', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError(
      'Record not found',
      { code: 'P2025', clientVersion: '6.19.0' },
    );

    filter.catch(prismaError, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
  });
});
