import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import type {
  DeleteProductResponse,
  PaginatedProductsResponse,
  ProductResponse,
} from './interfaces/product-responses.interface';
import { ProductsService } from './products.service';

@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Roles(UserRole.admin, UserRole.manager)
  async findAll(
    @Query() query: QueryProductsDto,
  ): Promise<PaginatedProductsResponse> {
    return this.productsService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.admin, UserRole.manager)
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ProductResponse> {
    return this.productsService.findOne(id);
  }

  @Post()
  @Roles(UserRole.admin)
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponse> {
    return this.productsService.create(dto, user);
  }

  @Put(':id')
  @Roles(UserRole.admin)
  async replace(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponse> {
    return this.productsService.update(id, dto, user);
  }

  @Patch(':id')
  @Roles(UserRole.admin)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponse> {
    return this.productsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.admin)
  async remove(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<DeleteProductResponse> {
    return this.productsService.remove(id);
  }
}
