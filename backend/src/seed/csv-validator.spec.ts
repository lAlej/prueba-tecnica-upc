import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
  isValidUpcACheckDigit,
  parseAndValidateCatalogCsv,
  parseStrictIsoUtcDate,
} from './csv-validator';

const HEADER =
  'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';

describe('csv-validator', () => {
  describe('isValidUpcACheckDigit', () => {
    it('validates correct UPC-A check digits including leading zeros', () => {
      expect(isValidUpcACheckDigit('795106933306')).toBe(true);
      expect(isValidUpcACheckDigit('010433218194')).toBe(true);
    });

    it('detects invalid UPC-A check digit (case Id 106)', () => {
      expect(isValidUpcACheckDigit('600133890832')).toBe(false);
    });
  });

  describe('parseStrictIsoUtcDate', () => {
    it('parses valid UTC ISO 8601 date', () => {
      const date = parseStrictIsoUtcDate('2026-01-15T14:30:00Z');
      expect(date?.toISOString()).toBe('2026-01-15T14:30:00.000Z');
    });

    it('rejects impossible calendar dates like Feb 30 and non-ISO formats', () => {
      expect(parseStrictIsoUtcDate('2026-02-30T10:00:00Z')).toBeNull();
      expect(parseStrictIsoUtcDate('15/03/2026 10:00')).toBeNull();
    });
  });

  describe('parseAndValidateCatalogCsv', () => {
    it('normalizes spaces and lowercase codes, preserves leading zeros, and loads invalid check digit with warning', () => {
      const csv = [
        HEADER,
        '102,Agua Mineral 1.5L,010433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
        '106,Yogur Griego Natural 150g,600133890832,LAC,LAC-YOG,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,dhernandez,dhernandez',
        '107,Pan Integral 600g, 863794026546 ,PAN,PAN-MOL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez',
        '108,Yogur Bebible Fresa 1L,235116155942,lac,lac-yog,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,kmartinez,kmartinez',
        '109,"Galletas de Avena, Pasas y Miel 300g",310341316471,SNK,SNK-GAL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
        '110,"Agua ""Premium"" Alcalina 600ml",525534192835,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,acastro,acastro',
      ].join('\n');

      const result = parseAndValidateCatalogCsv(csv);

      expect(result.validRows).toHaveLength(6);
      expect(result.rejectedRows).toHaveLength(0);
      expect(result.validRows[0].upcCode).toBe('010433218194');
      expect(result.validRows[1].upcCode).toBe('600133890832');
      expect(result.validRows[1].warnings[0]).toMatch(/Dígito verificador UPC-A inválido/);
      expect(result.validRows[2].upcCode).toBe('863794026546');
      expect(result.validRows[3].categoryCode).toBe('LAC');
      expect(result.validRows[3].subCategoryCode).toBe('LAC-YOG');
      expect(result.validRows[4].upcDescription).toBe(
        'Galletas de Avena, Pasas y Miel 300g',
      );
      expect(result.validRows[5].upcDescription).toBe(
        'Agua "Premium" Alcalina 600ml',
      );
    });

    it('rejects corrupt UPCs, duplicate UPCs, missing required fields, hierarchy mismatches, bad dates, and broken columns', () => {
      const csv = [
        HEADER,
        '9,Jugo de Naranja 1L Pack 6,731135748917,BEB,BEB-JUG,2025-11-07T14:51:29Z,2026-02-10T20:23:29Z,mrivera,jlopez',
        '101,Jugo de Naranja Natural 1L,731135748917,BEB,BEB-JUG,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez',
        '103,Agua Mineral 1.5L Pack 6,10433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
        '104,Queso Crema 200g,4.24E+11,LAC,LAC-QUE,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,kmartinez,kmartinez',
        '105,Detergente Líquido 3L,32871O122691,LIM,LIM-DET,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,acastro,acastro',
        '111,,276483503059,SNK,SNK-NUE,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez',
        '112,Leche Deslactosada 1L,166978480180,BEB,LAC-LEC,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,dhernandez,dhernandez',
        '113,Toallas de Cocina 2 Rollos,451462704829,,LIM-PAP,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,acastro,acastro',
        '114,Nachos Queso 200g,814893252886,SNK,,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
        '115,Pan Dulce Concha 4u,911718227828,PAN,PAN-DUL,2026-02-30T10:00:00Z,2026-04-02T18:45:00Z,kmartinez,kmartinez',
        '116,Croissant Mantequilla 2u,489638346573,PAN,PAN-DUL,15/03/2026 10:00,2026-04-02T18:45:00Z,kmartinez,kmartinez',
        '117,Bebida Energizante Mango 250ml,871331509834,BEB,BEB-ENE,2026-06-20T10:00:00Z,2026-01-05T09:00:00Z,dhernandez,acastro',
        '118,Cereal Maíz Azucarado 500g, Pack 2,930103105183,SNK,SNK-GAL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez',
      ].join('\n');

      const result = parseAndValidateCatalogCsv(csv);

      expect(result.validRows).toHaveLength(1);
      expect(result.rejectedRows).toHaveLength(12);
    });

    it('processes the real data/productos.csv cleanly (107 valid, 13 rejected)', () => {
      const csvPath = resolve(__dirname, '../../../data/productos.csv');
      const content = readFileSync(csvPath, 'utf-8');

      const result = parseAndValidateCatalogCsv(content);

      expect(result.totalRows).toBe(120);
      expect(result.validRows).toHaveLength(107);
      expect(result.rejectedRows).toHaveLength(13);
      expect(
        result.validRows.some((row) => row.upcCode === '010433218194'),
      ).toBe(true);
      expect(
        result.warnings.some((entry) => entry.upcCode === '600133890832'),
      ).toBe(true);
    });
  });
});
