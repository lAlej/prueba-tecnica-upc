import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { runSeed } from './seed.service';

describe('seed.service (idempotency and password hashing)', () => {
  let tempDir: string;
  let csvFilePath: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'upc-seed-test-'));
    csvFilePath = join(tempDir, 'sample.csv');
    writeFileSync(
      csvFilePath,
      [
        'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy',
        '1,Agua Mineral 1.5L,010433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
      ].join('\n'),
      'utf-8',
    );
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates categories, subcategories, products and bcrypt-hashed users on first run and skips duplicates on second run', async () => {
    const createdUsers: Array<{ email: string; passwordHash: string }> = [];

    const prismaMock = {
      category: {
        findMany: jest
          .fn()
          // 1st run: none exist -> after create -> 1 exists
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([{ id: 1, code: 'BEB' }])
          // 2nd run: already exists
          .mockResolvedValueOnce([{ id: 1, code: 'BEB' }])
          .mockResolvedValueOnce([{ id: 1, code: 'BEB' }]),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      subCategory: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([{ id: 10, code: 'BEB-AGU' }])
          .mockResolvedValueOnce([{ id: 10, code: 'BEB-AGU' }])
          .mockResolvedValueOnce([{ id: 10, code: 'BEB-AGU' }]),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      product: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([{ upcCode: '010433218194' }]),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
        count: jest.fn().mockResolvedValue(1),
      },
      user: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 1 })
          .mockResolvedValueOnce({ id: 2 }),
        create: jest.fn().mockImplementation(({ data }) => {
          createdUsers.push(data as { email: string; passwordHash: string });
          return Promise.resolve(data);
        }),
        count: jest.fn().mockResolvedValue(2),
      },
    };

    const firstReport = await runSeed(
      prismaMock as unknown as PrismaClient,
      csvFilePath,
    );
    expect(firstReport.categories.created).toBe(1);
    expect(firstReport.subCategories.created).toBe(1);
    expect(firstReport.products.created).toBe(1);
    expect(firstReport.users.created).toBe(2);

    // Verifica que las contraseñas NO se guardan en texto plano
    expect(createdUsers).toHaveLength(2);
    expect(createdUsers[0].passwordHash).not.toBe('Admin123!');
    expect(await bcrypt.compare('Admin123!', createdUsers[0].passwordHash)).toBe(
      true,
    );
    expect(
      await bcrypt.compare('Manager123!', createdUsers[1].passwordHash),
    ).toBe(true);

    // 2.ª ejecución: idempotente, cero duplicados
    const secondReport = await runSeed(
      prismaMock as unknown as PrismaClient,
      csvFilePath,
    );
    expect(secondReport.categories.created).toBe(0);
    expect(secondReport.subCategories.created).toBe(0);
    expect(secondReport.products.created).toBe(0);
    expect(secondReport.products.skippedExisting).toBe(1);
    expect(secondReport.users.created).toBe(0);
    expect(secondReport.users.existing).toBe(2);
  });
});
