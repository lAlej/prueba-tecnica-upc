import { parse } from 'csv-parse/sync';

const EXPECTED_HEADERS = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

const UPC_REGEX = /^\d{12}$/;
const ISO_UTC_REGEX = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

export interface ValidatedCatalogRow {
  lineNumber: number;
  sourceId: string;
  upcDescription: string;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
  warnings: string[];
}

export interface RejectedCatalogRow {
  lineNumber: number;
  sourceId: string;
  rawUpcCode: string;
  reasons: string[];
}

export interface CatalogWarningEntry {
  lineNumber: number;
  sourceId: string;
  upcCode: string;
  warnings: string[];
}

export interface CsvParseSummary {
  totalRows: number;
  validRows: ValidatedCatalogRow[];
  rejectedRows: RejectedCatalogRow[];
  warnings: CatalogWarningEntry[];
}

export function calculateUpcACheckDigit(firstElevenDigits: string): number {
  let oddSum = 0;
  let evenSum = 0;

  for (let i = 0; i < 11; i++) {
    const digit = Number(firstElevenDigits[i]);
    if (i % 2 === 0) {
      oddSum += digit;
    } else {
      evenSum += digit;
    }
  }

  const total = oddSum * 3 + evenSum;
  return (10 - (total % 10)) % 10;
}

export function isValidUpcACheckDigit(upcCode: string): boolean {
  if (!UPC_REGEX.test(upcCode)) {
    return false;
  }
  const expected = calculateUpcACheckDigit(upcCode.slice(0, 11));
  return Number(upcCode[11]) === expected;
}

export function parseStrictIsoUtcDate(value: string): Date | null {
  const match = ISO_UTC_REGEX.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hours = Number(match[4]);
  const minutes = Number(match[5]);
  const seconds = Number(match[6]);

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hours > 23 ||
    minutes > 59 ||
    seconds > 59
  ) {
    return null;
  }

  const date = new Date(
    Date.UTC(year, month - 1, day, hours, minutes, seconds),
  );

  // Evita que fechas inexistentes (ej. 2026-02-30) hagan rollover silencioso a marzo
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hours ||
    date.getUTCMinutes() !== minutes ||
    date.getUTCSeconds() !== seconds
  ) {
    return null;
  }

  return date;
}

export function parseAndValidateCatalogCsv(csvContent: string): CsvParseSummary {
  const records = parse(csvContent, {
    bom: true,
    columns: false,
    relax_column_count: true,
    skip_empty_lines: true,
  }) as string[][];

  if (records.length === 0) {
    throw new Error('El archivo CSV está vacío.');
  }

  const headerRow = records[0].map((col) => col.trim());
  const headersMatch =
    headerRow.length === EXPECTED_HEADERS.length &&
    EXPECTED_HEADERS.every((expected, idx) => headerRow[idx] === expected);

  if (!headersMatch) {
    throw new Error(
      `Encabezado CSV inválido. Esperado: ${EXPECTED_HEADERS.join(', ')}`,
    );
  }

  const dataRows = records.slice(1);
  const validRows: ValidatedCatalogRow[] = [];
  const rejectedRows: RejectedCatalogRow[] = [];
  const warningsList: CatalogWarningEntry[] = [];

  const seenUpcs = new Map<string, number>();
  const seenSourceIds = new Map<string, number>();
  const subCategoryOwner = new Map<string, string>();

  for (let i = 0; i < dataRows.length; i++) {
    const lineNumber = i + 2;
    const rawRow = dataRows[i];

    if (rawRow.length !== EXPECTED_HEADERS.length) {
      rejectedRows.push({
        lineNumber,
        sourceId: (rawRow[0] ?? '').trim(),
        rawUpcCode: (rawRow[2] ?? '').trim(),
        reasons: [
          `Número de columnas inválido: esperadas ${EXPECTED_HEADERS.length}, recibidas ${rawRow.length} (posible coma sin comillas)`,
        ],
      });
      continue;
    }

    const [
      rawId,
      rawDescription,
      rawUpcCode,
      rawCategoryCode,
      rawSubCategoryCode,
      rawDateAdded,
      rawUpdatedDate,
      rawAddedBy,
      rawModifiedBy,
    ] = rawRow;

    const reasons: string[] = [];
    const warnings: string[] = [];

    const sourceId = rawId.trim();
    const upcDescription = rawDescription.trim();
    const upcCode = rawUpcCode.trim();
    const trimmedCategoryCode = rawCategoryCode.trim();
    const trimmedSubCategoryCode = rawSubCategoryCode.trim();
    const categoryCode = trimmedCategoryCode.toUpperCase();
    const subCategoryCode = trimmedSubCategoryCode.toUpperCase();
    const dateAddedStr = rawDateAdded.trim();
    const updatedDateStr = rawUpdatedDate.trim();
    const addedBy = rawAddedBy.trim();
    const modifiedBy = rawModifiedBy.trim();

    if (rawUpcCode !== upcCode) {
      warnings.push('Espacios al inicio/final recortados en UpcCode');
    }

    if (
      (trimmedCategoryCode !== '' && trimmedCategoryCode !== categoryCode) ||
      (trimmedSubCategoryCode !== '' &&
        trimmedSubCategoryCode !== subCategoryCode)
    ) {
      warnings.push(
        `Códigos normalizados a mayúsculas (${trimmedCategoryCode}/${trimmedSubCategoryCode} -> ${categoryCode}/${subCategoryCode})`,
      );
    }

    if (!upcDescription) {
      reasons.push('UpcDescription está vacío');
    }

    if (!upcCode) {
      reasons.push('UpcCode es obligatorio');
    } else if (!UPC_REGEX.test(upcCode)) {
      reasons.push(
        `UpcCode inválido ("${upcCode}"): debe tener exactamente 12 dígitos numéricos`,
      );
    } else if (!isValidUpcACheckDigit(upcCode)) {
      const expectedDigit = calculateUpcACheckDigit(upcCode.slice(0, 11));
      warnings.push(
        `Dígito verificador UPC-A inválido (esperado ${expectedDigit}, recibido ${upcCode[11]}); cargado con advertencia`,
      );
    }

    if (!categoryCode) {
      reasons.push('CategoryCode es obligatorio');
    }

    if (!subCategoryCode) {
      reasons.push('SubCategoryCode es obligatorio');
    }

    if (categoryCode && subCategoryCode) {
      const existingOwner = subCategoryOwner.get(subCategoryCode);
      if (existingOwner && existingOwner !== categoryCode) {
        reasons.push(
          `Inconsistencia de jerarquía: SubCategoryCode "${subCategoryCode}" pertenece a "${existingOwner}", no a "${categoryCode}"`,
        );
      } else if (subCategoryCode.includes('-')) {
        const prefix = subCategoryCode.split('-')[0];
        if (prefix !== categoryCode) {
          reasons.push(
            `Inconsistencia de jerarquía: SubCategoryCode "${subCategoryCode}" no pertenece a CategoryCode "${categoryCode}"`,
          );
        }
      }
    }

    const dateAdded = parseStrictIsoUtcDate(dateAddedStr);
    if (!dateAdded) {
      reasons.push(
        `DateAdded inválida ("${dateAddedStr}"): se requiere fecha UTC válida en formato ISO 8601 (YYYY-MM-DDTHH:mm:ssZ)`,
      );
    }

    const updatedDate = parseStrictIsoUtcDate(updatedDateStr);
    if (!updatedDate) {
      reasons.push(
        `UpdatedDate inválida ("${updatedDateStr}"): se requiere fecha UTC válida en formato ISO 8601 (YYYY-MM-DDTHH:mm:ssZ)`,
      );
    }

    if (dateAdded && updatedDate && updatedDate.getTime() < dateAdded.getTime()) {
      reasons.push(
        `Inconsistencia temporal: UpdatedDate (${updatedDateStr}) es anterior a DateAdded (${dateAddedStr})`,
      );
    }

    if (!addedBy) {
      reasons.push('AddedBy es obligatorio');
    }

    if (!modifiedBy) {
      reasons.push('ModifiedBy es obligatorio');
    }

    if (upcCode && seenUpcs.has(upcCode)) {
      reasons.push(
        `UpcCode duplicado en el CSV ("${upcCode}", primera aparición en línea ${seenUpcs.get(upcCode)})`,
      );
    }

    if (reasons.length > 0) {
      rejectedRows.push({
        lineNumber,
        sourceId,
        rawUpcCode: upcCode,
        reasons,
      });
      continue;
    }

    if (sourceId && seenSourceIds.has(sourceId)) {
      warnings.push(
        `Id de origen "${sourceId}" duplicado en el CSV (primera aparición en línea ${seenSourceIds.get(sourceId)}); cargado con ID autogenerado`,
      );
    }

    seenUpcs.set(upcCode, lineNumber);
    if (sourceId && !seenSourceIds.has(sourceId)) {
      seenSourceIds.set(sourceId, lineNumber);
    }
    subCategoryOwner.set(subCategoryCode, categoryCode);

    const validatedRow: ValidatedCatalogRow = {
      lineNumber,
      sourceId,
      upcDescription,
      upcCode,
      categoryCode,
      subCategoryCode,
      dateAdded: dateAdded!,
      updatedDate: updatedDate!,
      addedBy,
      modifiedBy,
      warnings,
    };

    validRows.push(validatedRow);
    if (warnings.length > 0) {
      warningsList.push({
        lineNumber,
        sourceId,
        upcCode,
        warnings,
      });
    }
  }

  return {
    totalRows: dataRows.length,
    validRows,
    rejectedRows,
    warnings: warningsList,
  };
}
