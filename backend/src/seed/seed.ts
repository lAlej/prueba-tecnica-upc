import { PrismaClient } from '@prisma/client';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { runSeed, SeedExecutionReport } from './seed.service';

function printReport(report: SeedExecutionReport): void {
  console.log('\n=== Resumen de Carga Inicial (Catálogo UPC + Usuarios) ===');
  console.log(`Archivo CSV:            ${report.csvPath}`);
  console.log(`Filas de datos leídas:  ${report.totalRowsRead}`);
  console.log(`Filas válidas:          ${report.validRowsCount}`);
  console.log(`Filas rechazadas:       ${report.rejectedRows.length}`);
  console.log(`Filas con advertencias: ${report.warnings.length}`);
  console.log('----------------------------------------------------------');
  console.log(
    `Categorías:    +${report.categories.created} creadas | ${report.categories.existing} existentes | ${report.categories.totalInDb} total en BD`,
  );
  console.log(
    `SubCategorías: +${report.subCategories.created} creadas | ${report.subCategories.existing} existentes | ${report.subCategories.totalInDb} total en BD`,
  );
  console.log(
    `Productos:     +${report.products.created} creados | ${report.products.skippedExisting} omitidos (ya existían) | ${report.products.totalInDb} total en BD`,
  );
  console.log(
    `Usuarios:      +${report.users.created} creados | ${report.users.existing} existentes | ${report.users.totalInDb} total en BD`,
  );

  if (report.warnings.length > 0) {
    console.log('\n[ADVERTENCIAS — filas cargadas tras normalización o aviso]');
    for (const item of report.warnings) {
      console.log(
        `  - Línea ${item.lineNumber} (Id=${item.sourceId}, UPC=${item.upcCode}): ${item.warnings.join(' | ')}`,
      );
    }
  }

  if (report.rejectedRows.length > 0) {
    console.log('\n[RECHAZADAS — filas excluidas por violar integridad/reglas]');
    for (const item of report.rejectedRows) {
      console.log(
        `  - Línea ${item.lineNumber} (Id=${item.sourceId || 'N/A'}, UPC=${item.rawUpcCode || 'N/A'}): ${item.reasons.join(' | ')}`,
      );
    }
  }

  console.log('==========================================================\n');
}

async function main(): Promise<void> {
  const inputPath =
    process.argv[2] ?? process.env.CSV_PATH ?? '../data/productos.csv';
  const resolvedPath = resolve(process.cwd(), inputPath);

  if (!existsSync(resolvedPath)) {
    throw new Error(`No se encontró el archivo CSV en: ${resolvedPath}`);
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    const report = await runSeed(prisma, resolvedPath);
    printReport(report);
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(
    'Error ejecutando la carga inicial:',
    error instanceof Error ? error.message : String(error),
  );
  process.exit(1);
});
