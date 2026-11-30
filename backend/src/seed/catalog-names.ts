const CATEGORY_NAMES: Record<string, string> = {
  BEB: 'Bebidas',
  LAC: 'Lácteos',
  LIM: 'Limpieza',
  PAN: 'Panadería',
  SNK: 'Snacks',
};

const SUBCATEGORY_NAMES: Record<string, string> = {
  'BEB-AGU': 'Aguas',
  'BEB-ENE': 'Energizantes e Hidratantes',
  'BEB-GAS': 'Gaseosas',
  'BEB-JUG': 'Jugos y Néctares',
  'LAC-LEC': 'Leches',
  'LAC-QUE': 'Quesos',
  'LAC-YOG': 'Yogures',
  'LIM-DES': 'Desinfectantes',
  'LIM-DET': 'Detergentes y Lavandería',
  'LIM-PAP': 'Papel y Toallas',
  'PAN-DUL': 'Pan Dulce',
  'PAN-MOL': 'Pan de Molde',
  'PAN-TOR': 'Tortillas y Tostadas',
  'SNK-DUL': 'Dulces y Barras',
  'SNK-GAL': 'Galletas',
  'SNK-NUE': 'Nueces y Semillas',
  'SNK-PAP': 'Papas y Frituras',
};

export function resolveCategoryName(code: string): string {
  return CATEGORY_NAMES[code] ?? code;
}

export function resolveSubCategoryName(code: string): string {
  return SUBCATEGORY_NAMES[code] ?? code;
}
