import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  DeleteProductResponse,
  PaginatedProductsResponse,
  ProductResponse,
} from './interfaces/product-responses.interface';
import { PRODUCT_INCLUDE, toProductResponse } from './mappers/product.mapper';

const MAX_PG_INT4 = 2_147_483_647;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private assertValidInt4Id(id: number): void {
    if (!Number.isInteger(id) || id < 1 || id > MAX_PG_INT4) {
      throw new NotFoundException(`El producto con id ${id} no existe.`);
    }
  }

  async findAll(query: QueryProductsDto): Promise<PaginatedProductsResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (query.search) {
      where.OR = [
        { upcDescription: { contains: query.search, mode: 'insensitive' } },
        { upcCode: { contains: query.search } },
      ];
    }

    if (query.subCategoryCode || query.categoryCode) {
      where.subCategory = {
        ...(query.subCategoryCode ? { code: query.subCategoryCode } : {}),
        ...(query.categoryCode
          ? { category: { code: query.categoryCode } }
          : {}),
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: PRODUCT_INCLUDE,
        orderBy: [{ updatedDate: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: items.map(toProductResponse),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: number): Promise<ProductResponse> {
    this.assertValidInt4Id(id);

    const product = await this.prisma.product.findUnique({
      where: { id },
      include: PRODUCT_INCLUDE,
    });

    if (!product) {
      throw new NotFoundException(`El producto con id ${id} no existe.`);
    }

    return toProductResponse(product);
  }

  async create(
    dto: CreateProductDto,
    user: AuthenticatedUser,
  ): Promise<ProductResponse> {
    const existingUpc = await this.prisma.product.findUnique({
      where: { upcCode: dto.upcCode },
      select: { id: true },
    });

    if (existingUpc) {
      throw new ConflictException(
        `Ya existe un producto con el código UPC "${dto.upcCode}".`,
      );
    }

    const subCategoryId = await this.resolveSubCategoryId(
      dto.categoryCode,
      dto.subCategoryCode,
    );

    const now = new Date();
    const created = await this.prisma.product.create({
      data: {
        upcCode: dto.upcCode,
        upcDescription: dto.upcDescription,
        subCategoryId,
        dateAdded: now,
        updatedDate: now,
        addedBy: user.email,
        modifiedBy: user.email,
      },
      include: PRODUCT_INCLUDE,
    });

    return toProductResponse(created);
  }

  async update(
    id: number,
    dto: UpdateProductDto,
    user: AuthenticatedUser,
  ): Promise<ProductResponse> {
    this.assertValidInt4Id(id);

    const existing = await this.prisma.product.findUnique({
      where: { id },
      select: { id: true, upcCode: true },
    });

    if (!existing) {
      throw new NotFoundException(`El producto con id ${id} no existe.`);
    }

    if (dto.upcCode !== existing.upcCode) {
      const duplicateUpc = await this.prisma.product.findUnique({
        where: { upcCode: dto.upcCode },
        select: { id: true },
      });

      if (duplicateUpc) {
        throw new ConflictException(
          `Ya existe un producto con el código UPC "${dto.upcCode}".`,
        );
      }
    }

    const subCategoryId = await this.resolveSubCategoryId(
      dto.categoryCode,
      dto.subCategoryCode,
    );

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        upcCode: dto.upcCode,
        upcDescription: dto.upcDescription,
        subCategoryId,
        updatedDate: new Date(),
        modifiedBy: user.email,
      },
      include: PRODUCT_INCLUDE,
    });

    return toProductResponse(updated);
  }

  async remove(id: number): Promise<DeleteProductResponse> {
    this.assertValidInt4Id(id);

    const existing = await this.prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException(`El producto con id ${id} no existe.`);
    }

    await this.prisma.product.delete({ where: { id } });
    return { deleted: true, id };
  }

  private async resolveSubCategoryId(
    categoryCode: string,
    subCategoryCode: string,
  ): Promise<number> {
    const [category, subCategory] = await Promise.all([
      this.prisma.category.findUnique({
        where: { code: categoryCode },
        select: { id: true, code: true },
      }),
      this.prisma.subCategory.findUnique({
        where: { code: subCategoryCode },
        select: {
          id: true,
          code: true,
          category: { select: { code: true } },
        },
      }),
    ]);

    if (!category) {
      throw new BadRequestException(
        `La categoría "${categoryCode}" no existe.`,
      );
    }

    if (!subCategory) {
      throw new BadRequestException(
        `La subcategoría "${subCategoryCode}" no existe.`,
      );
    }

    if (subCategory.category.code !== category.code) {
      throw new BadRequestException(
        `La subcategoría "${subCategoryCode}" no pertenece a la categoría "${categoryCode}".`,
      );
    }

    return subCategory.id;
  }
}
