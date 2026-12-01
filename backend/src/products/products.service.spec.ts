import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

const adminUser: AuthenticatedUser = {
  sub: 1,
  email: 'admin@prueba.local',
  role: UserRole.admin,
};

const sampleDbProduct = {
  id: 1,
  upcCode: '010433218194',
  upcDescription: 'Agua Mineral 1.5L',
  subCategoryId: 10,
  dateAdded: new Date('2026-03-10T15:20:00.000Z'),
  updatedDate: new Date('2026-04-02T18:45:00.000Z'),
  addedBy: 'admin@prueba.local',
  modifiedBy: 'admin@prueba.local',
  subCategory: {
    code: 'BEB-AGU',
    name: 'Aguas',
    category: {
      code: 'BEB',
      name: 'Bebidas',
    },
  },
};

describe('ProductsService', () => {
  let service: ProductsService;
  let prismaMock: {
    product: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    category: {
      findUnique: jest.Mock;
    };
    subCategory: {
      findUnique: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      product: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      category: {
        findUnique: jest.fn(),
      },
      subCategory: {
        findUnique: jest.fn(),
      },
    };

    service = new ProductsService(prismaMock as unknown as PrismaService);
  });

  it('lists paginated products formatted with UTC ISO 8601 dates', async () => {
    prismaMock.product.findMany.mockResolvedValue([sampleDbProduct]);
    prismaMock.product.count.mockResolvedValue(1);

    const result = await service.findAll({ page: 1, limit: 20 });

    expect(result.meta).toEqual({
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
    expect(result.data[0]).toEqual({
      id: 1,
      upcCode: '010433218194',
      upcDescription: 'Agua Mineral 1.5L',
      categoryCode: 'BEB',
      categoryName: 'Bebidas',
      subCategoryCode: 'BEB-AGU',
      subCategoryName: 'Aguas',
      dateAdded: '2026-03-10T15:20:00Z',
      updatedDate: '2026-04-02T18:45:00Z',
      addedBy: 'admin@prueba.local',
      modifiedBy: 'admin@prueba.local',
    });
  });

  it('throws 404 when product id does not exist or exceeds PostgreSQL INT4 range', async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);

    await expect(service.findOne(9999)).rejects.toThrow(NotFoundException);
    await expect(service.findOne(9999999999999)).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      service.update(
        9999,
        {
          upcCode: '010433218194',
          upcDescription: 'Producto',
          categoryCode: 'BEB',
          subCategoryCode: 'BEB-AGU',
        },
        adminUser,
      ),
    ).rejects.toThrow(NotFoundException);
    await expect(service.remove(9999)).rejects.toThrow(NotFoundException);
  });

  it('creates a product assigning audit fields from authenticated user in UTC', async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);
    prismaMock.category.findUnique.mockResolvedValue({ id: 1, code: 'BEB' });
    prismaMock.subCategory.findUnique.mockResolvedValue({
      id: 10,
      code: 'BEB-AGU',
      category: { code: 'BEB' },
    });
    prismaMock.product.create.mockResolvedValue(sampleDbProduct);

    const created = await service.create(
      {
        upcCode: '010433218194',
        upcDescription: 'Agua Mineral 1.5L',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-AGU',
      },
      adminUser,
    );

    expect(created.upcCode).toBe('010433218194');
    const createCall = prismaMock.product.create.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(createCall.data.addedBy).toBe('admin@prueba.local');
    expect(createCall.data.modifiedBy).toBe('admin@prueba.local');
    expect(createCall.data.dateAdded).toBeInstanceOf(Date);
    expect(createCall.data.updatedDate).toBeInstanceOf(Date);
  });

  it('throws 409 Conflict when creating with a duplicate upcCode', async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: 1 });

    await expect(
      service.create(
        {
          upcCode: '010433218194',
          upcDescription: 'Duplicado',
          categoryCode: 'BEB',
          subCategoryCode: 'BEB-AGU',
        },
        adminUser,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('throws 400 BadRequest when subCategoryCode does not belong to categoryCode', async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);
    prismaMock.category.findUnique.mockResolvedValue({ id: 1, code: 'BEB' });
    prismaMock.subCategory.findUnique.mockResolvedValue({
      id: 20,
      code: 'LAC-LEC',
      category: { code: 'LAC' },
    });

    await expect(
      service.create(
        {
          upcCode: '123456789012',
          upcDescription: 'Inconsistente',
          categoryCode: 'BEB',
          subCategoryCode: 'LAC-LEC',
        },
        adminUser,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws 409 Conflict when updating to an upcCode used by another product', async () => {
    prismaMock.product.findUnique
      .mockResolvedValueOnce({ id: 1, upcCode: '010433218194' })
      .mockResolvedValueOnce({ id: 2 });

    await expect(
      service.update(
        1,
        {
          upcCode: '795106933306',
          upcDescription: 'Editado',
          categoryCode: 'BEB',
          subCategoryCode: 'BEB-AGU',
        },
        adminUser,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('deletes an existing product and returns confirmation', async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.product.delete.mockResolvedValue({ id: 1 });

    await expect(service.remove(1)).resolves.toEqual({ deleted: true, id: 1 });
  });

  it('validates mandatory DTO fields and 12-digit upcCode format on create and edit', async () => {
    const invalidCreate = plainToInstance(CreateProductDto, {
      upcCode: '12345',
      upcDescription: '',
      categoryCode: '',
      subCategoryCode: '',
    });
    const invalidUpdate = plainToInstance(UpdateProductDto, {
      upcCode: 'ABC123456789',
      upcDescription: '   ',
      categoryCode: '',
      subCategoryCode: '',
    });

    const createErrors = await validate(invalidCreate);
    const updateErrors = await validate(invalidUpdate);

    expect(createErrors.map((e) => e.property)).toEqual(
      expect.arrayContaining([
        'upcCode',
        'upcDescription',
        'categoryCode',
        'subCategoryCode',
      ]),
    );
    expect(updateErrors.map((e) => e.property)).toEqual(
      expect.arrayContaining([
        'upcCode',
        'upcDescription',
        'categoryCode',
        'subCategoryCode',
      ]),
    );
  });

  it('builds SQL where filters for search, categoryCode and subCategoryCode', async () => {
    prismaMock.product.findMany.mockResolvedValue([]);
    prismaMock.product.count.mockResolvedValue(0);

    await service.findAll({
      page: 2,
      limit: 10,
      search: 'Leche',
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-LEC',
    });

    const findCall = prismaMock.product.findMany.mock.calls[0][0] as {
      where: Record<string, unknown>;
      skip: number;
      take: number;
    };
    expect(findCall.skip).toBe(10);
    expect(findCall.take).toBe(10);
    expect(findCall.where).toEqual({
      OR: [
        { upcDescription: { contains: 'Leche', mode: 'insensitive' } },
        { upcCode: { contains: 'Leche' } },
      ],
      subCategory: {
        code: 'LAC-LEC',
        category: { code: 'LAC' },
      },
    });
  });

  it('updates modifiedBy and updatedDate without altering dateAdded or addedBy', async () => {
    prismaMock.product.findUnique.mockResolvedValueOnce({
      id: 1,
      upcCode: '010433218194',
    });
    prismaMock.category.findUnique.mockResolvedValue({ id: 1, code: 'BEB' });
    prismaMock.subCategory.findUnique.mockResolvedValue({
      id: 11,
      code: 'BEB-GAS',
      category: { code: 'BEB' },
    });
    prismaMock.product.update.mockResolvedValue({
      ...sampleDbProduct,
      upcDescription: 'Agua Mineral Editada',
      modifiedBy: 'admin@prueba.local',
    });

    await service.update(
      1,
      {
        upcCode: '010433218194',
        upcDescription: 'Agua Mineral Editada',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-GAS',
      },
      adminUser,
    );

    const updateCall = prismaMock.product.update.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(updateCall.data.modifiedBy).toBe('admin@prueba.local');
    expect(updateCall.data.updatedDate).toBeInstanceOf(Date);
    expect(updateCall.data.addedBy).toBeUndefined();
    expect(updateCall.data.dateAdded).toBeUndefined();
  });
});
