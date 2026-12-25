export type FinanceCategory = {
  id: string;
  label: string;
  icon: string;
  color: string;
  source: 'preset' | 'custom' | 'legacy';
};

export type StoredFinanceCategory = Omit<FinanceCategory, 'source'>;

export type FinanceCategoryUsage = {
  categoryId: string;
  usedAt: number;
};

export type FinanceCategoryCatalog = {
  categories: FinanceCategory[];
  usage: FinanceCategoryUsage[];
};

const CATEGORY_PREFIX = 'finance-category:v1:';
export const DEFAULT_CATEGORY_ICON = 'tag-outline';
export const DEFAULT_CATEGORY_COLOR = '#526878';

export const CATEGORY_ICONS = [
  'tag-outline', 'food-outline', 'car-outline', 'home-outline', 'heart-pulse',
  'briefcase-outline', 'school-outline', 'tools', 'paw', 'gift-outline',
];
export const CATEGORY_COLORS = [
  '#526878', '#A34F2D', '#286C9B', '#347453', '#8053A0', '#A33F62',
];

export function normalizeCategoryName(value: string): string {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function cleanCategoryLabel(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function categoryIdForName(name: string): string {
  const normalized = normalizeCategoryName(name);
  if (!normalized) {
    throw new Error('Saisis un nom de catégorie.');
  }
  return CATEGORY_PREFIX + encodeURIComponent(normalized);
}

function decodeCategoryId(value: string): string | null {
  if (!value.startsWith(CATEGORY_PREFIX)) {
    return null;
  }
  try {
    const name = decodeURIComponent(value.slice(CATEGORY_PREFIX.length));
    return normalizeCategoryName(name) ? name : null;
  } catch {
    return null;
  }
}

// Les anciennes lignes contiennent parfois directement le libellé.
export function canonicalCategoryId(value: string | null | undefined): string | null {
  if (!value || !normalizeCategoryName(value)) {
    return null;
  }
  return categoryIdForName(decodeCategoryId(value) ?? value);
}

export function sameCategory(left: string | null | undefined, right: string | null | undefined): boolean {
  const id = canonicalCategoryId(left);
  return id !== null && id === canonicalCategoryId(right);
}

const presetDefinitions: Array<[string, string, string]> = [
  ['Alimentation', 'food-outline', '#A34F2D'],
  ['Transport', 'car-outline', '#286C9B'],
  ['Logement', 'home-outline', '#795B42'],
  ['Eau et électricité', 'flash-outline', '#286C9B'],
  ['Internet et téléphone', 'cellphone', '#5266A0'],
  ['Santé', 'heart-pulse', '#A33F62'],
  ['Plaisirs et loisirs', 'party-popper', '#8053A0'],
  ['Vêtements et accessoires', 'hanger', '#8053A0'],
  ['Études et formations', 'school-outline', '#286C9B'],
  ['Famille et aides', 'account-heart-outline', '#A33F62'],
  ['Abonnements', 'calendar-sync-outline', '#5266A0'],
  ['Restaurants et sorties', 'silverware-fork-knife', '#A34F2D'],
  ['Achats personnels', 'shopping-outline', '#8053A0'],
  ['Hygiène et beauté', 'flower-outline', '#A33F62'],
  ['Sport', 'run', '#347453'],
  ['Équipements et matériels', 'tools', '#526878'],
  ['Activités professionnelles', 'briefcase-outline', '#286C9B'],
  ['Élevage', 'paw', '#347453'],
  ['Entretien et réparations', 'wrench-outline', '#795B42'],
  ['Frais bancaires', 'bank-outline', '#526878'],
  ['Imprévus', 'alert-circle-outline', '#A34F2D'],
  ['Autres', 'dots-horizontal', '#526878'],
];

export const PRESET_FINANCE_CATEGORIES: readonly FinanceCategory[] = presetDefinitions.map(
  ([label, icon, color]) => ({id: categoryIdForName(label), label, icon, color, source: 'preset'}),
);

export function buildCategoryCatalog(
  custom: readonly StoredFinanceCategory[],
  historicalIds: readonly (string | null | undefined)[],
): FinanceCategory[] {
  const categories = new Map(PRESET_FINANCE_CATEGORIES.map(category => [category.id, category]));
  for (const item of custom) {
    const id = canonicalCategoryId(item.id);
    if (id && !categories.has(id)) {
      categories.set(id, {...item, id, source: 'custom'});
    }
  }
  for (const value of historicalIds) {
    const id = canonicalCategoryId(value);
    if (id && value && !categories.has(id)) {
      categories.set(id, {
        id,
        label: cleanCategoryLabel(decodeCategoryId(value) ?? value),
        icon: DEFAULT_CATEGORY_ICON,
        color: DEFAULT_CATEGORY_COLOR,
        source: 'legacy',
      });
    }
  }
  return [...categories.values()];
}

export function categoryLabel(value: string | null | undefined, categories: readonly FinanceCategory[]): string {
  const id = canonicalCategoryId(value);
  return categories.find(category => category.id === id)?.label ??
    (value ? cleanCategoryLabel(decodeCategoryId(value) ?? value) : '');
}

export function rankCategories(
  categories: readonly FinanceCategory[],
  usage: readonly FinanceCategoryUsage[],
  now: number,
): FinanceCategory[] {
  const scores = new Map<string, {count: number; lastUsed: number}>();
  for (const event of usage) {
    const id = canonicalCategoryId(event.categoryId);
    if (!id || !Number.isFinite(event.usedAt)) {
      continue;
    }
    const previous = scores.get(id) ?? {count: 0, lastUsed: -Infinity};
    scores.set(id, {count: previous.count + 1, lastUsed: Math.max(previous.lastUsed, event.usedAt)});
  }
  return categories.map((category, index) => {
    const usageScore = scores.get(category.id);
    const ageDays = usageScore ? Math.max(0, (now - usageScore.lastUsed) / 86_400_000) : 0;
    const score = usageScore ? 4 * Math.log1p(usageScore.count) + 3 * Math.exp(-ageDays / 30) : 0;
    return {category, index, score};
  }).sort((left, right) => right.score - left.score || left.index - right.index)
    .map(item => item.category);
}

function editDistance(left: string, right: string): number {
  let row = Array.from({length: right.length + 1}, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= right.length; j += 1) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[right.length];
}

export function findSimilarCategories(
  input: string,
  categories: readonly FinanceCategory[],
): FinanceCategory[] {
  const query = normalizeCategoryName(input);
  if (query.length < 3) {
    return [];
  }
  return categories.map(category => {
    const label = normalizeCategoryName(category.label);
    const similarity = label === query ? 1 :
      Math.max(1 - editDistance(query, label) / Math.max(query.length, label.length),
        label.startsWith(query) || query.startsWith(label) ? 0.8 : 0);
    return {category, similarity};
  }).filter(item => item.similarity >= 0.72)
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, 3)
    .map(item => item.category);
}
