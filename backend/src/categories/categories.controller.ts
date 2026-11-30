import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CategoriesService } from './categories.service';
import type {
  CategoryResponse,
  SubCategoryResponse,
} from './interfaces/category-responses.interface';

@Controller('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.admin, UserRole.manager)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async findAll(): Promise<CategoryResponse[]> {
    return this.categoriesService.findAll();
  }

  @Get(':categoryCode/subcategories')
  async findSubCategories(
    @Param('categoryCode') categoryCode: string,
  ): Promise<SubCategoryResponse[]> {
    return this.categoriesService.findSubCategoriesByCategoryCode(categoryCode);
  }
}
