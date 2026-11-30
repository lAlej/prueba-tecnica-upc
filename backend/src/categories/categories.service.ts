import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CategoryResponse,
  SubCategoryResponse,
} from './interfaces/category-responses.interface';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CategoryResponse[]> {
    return this.prisma.category.findMany({
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { code: 'asc' },
    });
  }

  async findSubCategoriesByCategoryCode(
    categoryCode: string,
  ): Promise<SubCategoryResponse[]> {
    const normalizedCode = categoryCode.trim().toUpperCase();

    const category = await this.prisma.category.findUnique({
      where: { code: normalizedCode },
      select: {
        code: true,
        subcategories: {
          select: {
            id: true,
            code: true,
            name: true,
          },
          orderBy: { code: 'asc' },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(
        `La categoría "${normalizedCode}" no existe.`,
      );
    }

    return category.subcategories.map((sub) => ({
      id: sub.id,
      code: sub.code,
      name: sub.name,
      categoryCode: category.code,
    }));
  }
}
