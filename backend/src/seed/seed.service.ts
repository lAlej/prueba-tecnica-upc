import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { readFileSync } from 'fs';
import { resolveCategoryName, resolveSubCategoryName } from './catalog-names';
import {
  CatalogWarningEntry,
  parseAndValidateCatalogCsv,
  RejectedCatalogRow,
} from './csv-validator';

const BCRYPT_ROUNDS = 10;

const INITIAL_USERS: ReadonlyArray<{
  email: string;
  password: string;
  role: UserRole;
}> = [
  {
    email: 'admin@prueba.local',
    password: 'Admin123!',
    role: UserRole.admin,
  },
  {
    email: 'manager@prueba.local',
    password: 'Manager123!',
    role: UserRole.manager,
  },
];

export interface SeedExecutionReport {
  csvPath: string;
  totalRowsRead: number;
  validRowsCount: number;
  categories: { created: number; existing: number; totalInDb: number };
  subCategories: { created: number; existing: number; totalInDb: number };
  products: { created: number; skippedExisting: number; totalInDb: number };
  users: { created: number; existing: number; totalInDb: number };
  warnings: CatalogWarningEntry[];
  rejectedRows: RejectedCatalogRow[];
}

export async function runSeed(
  prisma: PrismaClient,
  csvPath: string,
): Promise<SeedExecutionReport> {
  const csvContent = readFileSync(csvPath, 'utf-8');
  const parsed = parseAndValidateCatalogCsv(csvContent);

  // 1. Categorías (idempotente)
  const uniqueCategoryCodes = Array.from(
    new Set(parsed.validRows.map((r) => r.categoryCode)),
  );
  const existingCategories = await prisma.category.findMany({
    where: { code: { in: uniqueCategoryCodes } },
    select: { id: true, code: true },
  });
  const existingCategorySet = new Set(existingCategories.map((c) => c.code));
  const categoriesToCreate = uniqueCategoryCodes
    .filter((code) => !existingCategorySet.has(code))
    .map((code) => ({
      code,
      name: resolveCategoryName(code),
    }));

  if (categoriesToCreate.length > 0) {
    await prisma.category.createMany({
      data: categoriesToCreate,
      skipDuplicates: true,
    });
  }

  const allCategories = await prisma.category.findMany({
    select: { id: true, code: true },
  });
  const categoryIdByCode = new Map(allCategories.map((c) => [c.code, c.id]));

  // 2. SubCategorías (idempotente)
  const subCategoryToCategoryCode = new Map<string, string>();
  for (const row of parsed.validRows) {
    if (!subCategoryToCategoryCode.has(row.subCategoryCode)) {
      subCategoryToCategoryCode.set(row.subCategoryCode, row.categoryCode);
    }
  }

  const uniqueSubCategoryCodes = Array.from(subCategoryToCategoryCode.keys());
  const existingSubCategories = await prisma.subCategory.findMany({
    where: { code: { in: uniqueSubCategoryCodes } },
    select: { id: true, code: true },
  });
  const existingSubCategorySet = new Set(
    existingSubCategories.map((sc) => sc.code),
  );

  const subCategoriesToCreate = uniqueSubCategoryCodes
    .filter((code) => !existingSubCategorySet.has(code))
    .map((code) => {
      const catCode = subCategoryToCategoryCode.get(code)!;
      const categoryId = categoryIdByCode.get(catCode)!;
      return {
        code,
        name: resolveSubCategoryName(code),
        categoryId,
      };
    });

  if (subCategoriesToCreate.length > 0) {
    await prisma.subCategory.createMany({
      data: subCategoriesToCreate,
      skipDuplicates: true,
    });
  }

  const allSubCategories = await prisma.subCategory.findMany({
    select: { id: true, code: true },
  });
  const subCategoryIdByCode = new Map(
    allSubCategories.map((sc) => [sc.code, sc.id]),
  );

  // 3. Productos (idempotente por upcCode)
  const candidateUpcs = parsed.validRows.map((r) => r.upcCode);
  const existingProducts = await prisma.product.findMany({
    where: { upcCode: { in: candidateUpcs } },
    select: { upcCode: true },
  });
  const existingUpcSet = new Set(existingProducts.map((p) => p.upcCode));

  const productsToCreate = parsed.validRows
    .filter((row) => !existingUpcSet.has(row.upcCode))
    .map((row) => ({
      upcCode: row.upcCode,
      upcDescription: row.upcDescription,
      subCategoryId: subCategoryIdByCode.get(row.subCategoryCode)!,
      dateAdded: row.dateAdded,
      updatedDate: row.updatedDate,
      addedBy: row.addedBy,
      modifiedBy: row.modifiedBy,
    }));

  if (productsToCreate.length > 0) {
    await prisma.product.createMany({
      data: productsToCreate,
      skipDuplicates: true,
    });
  }

  const totalProductsInDb = await prisma.product.count();

  // 4. Usuarios iniciales (idempotente, contraseñas hasheadas con bcrypt)
  let usersCreated = 0;
  let usersExisting = 0;

  for (const userDef of INITIAL_USERS) {
    const existingUser = await prisma.user.findUnique({
      where: { email: userDef.email },
      select: { id: true },
    });

    if (existingUser) {
      usersExisting++;
      continue;
    }

    const passwordHash = await bcrypt.hash(userDef.password, BCRYPT_ROUNDS);
    await prisma.user.create({
      data: {
        email: userDef.email,
        passwordHash,
        role: userDef.role,
      },
    });
    usersCreated++;
  }

  const totalUsersInDb = await prisma.user.count();

  return {
    csvPath,
    totalRowsRead: parsed.totalRows,
    validRowsCount: parsed.validRows.length,
    categories: {
      created: categoriesToCreate.length,
      existing: existingCategories.length,
      totalInDb: allCategories.length,
    },
    subCategories: {
      created: subCategoriesToCreate.length,
      existing: existingSubCategories.length,
      totalInDb: allSubCategories.length,
    },
    products: {
      created: productsToCreate.length,
      skippedExisting: existingProducts.length,
      totalInDb: totalProductsInDb,
    },
    users: {
      created: usersCreated,
      existing: usersExisting,
      totalInDb: totalUsersInDb,
    },
    warnings: parsed.warnings,
    rejectedRows: parsed.rejectedRows,
  };
}
