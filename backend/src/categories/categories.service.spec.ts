import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CategoriesService } from './categories.service';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prismaMock: {
    category: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      category: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };
    service = new CategoriesService(prismaMock as unknown as PrismaService);
  });

  it('returns all categories ordered by code', async () => {
    prismaMock.category.findMany.mockResolvedValue([
      { id: 1, code: 'BEB', name: 'Bebidas' },
      { id: 2, code: 'LAC', name: 'Lácteos' },
    ]);

    const result = await service.findAll();

    expect(result).toHaveLength(2);
    expect(result[0].code).toBe('BEB');
  });

  it('returns subcategories belonging to a category (case-insensitive)', async () => {
    prismaMock.category.findUnique.mockResolvedValue({
      code: 'BEB',
      subcategories: [
        { id: 10, code: 'BEB-AGU', name: 'Aguas' },
        { id: 11, code: 'BEB-GAS', name: 'Gaseosas' },
      ],
    });

    const result = await service.findSubCategoriesByCategoryCode(' beb ');

    expect(result).toEqual([
      { id: 10, code: 'BEB-AGU', name: 'Aguas', categoryCode: 'BEB' },
      { id: 11, code: 'BEB-GAS', name: 'Gaseosas', categoryCode: 'BEB' },
    ]);
  });

  it('throws 404 when category does not exist', async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);

    await expect(
      service.findSubCategoriesByCategoryCode('NOEXISTE'),
    ).rejects.toThrow(NotFoundException);
  });
});
