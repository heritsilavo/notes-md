import {useCallback, useMemo, useState} from 'react';
import {
  PRESET_FINANCE_CATEGORIES,
  rankCategories,
} from '../domain/categories';
import type {FinanceCategoryCatalog} from '../domain/categories';
import {FinanceCategoryService} from '../infrastructure/finance-category-service';

export function useFinanceCategories() {
  const [catalog, setCatalog] = useState<FinanceCategoryCatalog>(() => ({
    categories: [...PRESET_FINANCE_CATEGORIES],
    usage: [],
  }));

  const refresh = useCallback(async () => {
    setCatalog(await FinanceCategoryService.getCatalog());
  }, []);

  const createCategory = useCallback(async (label: string, icon: string, color: string) => {
    const category = await FinanceCategoryService.createCategory(label, icon, color);
    setCatalog(current => current.categories.some(item => item.id === category.id)
      ? current
      : {...current, categories: [...current.categories, category]});
    return category;
  }, []);

  const ranked = useMemo(
    () => rankCategories(catalog.categories, catalog.usage, Date.now()),
    [catalog],
  );
  return {categories: catalog.categories, ranked, refresh, createCategory};
}
