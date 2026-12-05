import type { Category, Dish } from '@/types/database';

/** Categorías del menú público que nunca llevan contornos. */
const EXCLUDED_SIDE_CATEGORIES = ['bebidas', 'postres'];

/**
 * Orden de las secciones del menú del día.
 * Almuerzos va primero; contornos, bebidas y postres quedan al final.
 * El resto conserva display_order. Las categorías sin platos del día no entran en la lista.
 */
export function compareDailyCategories(a: Category, b: Category): number {
  const orderDiff = dailyCategoryOrder(a) - dailyCategoryOrder(b);
  if (orderDiff !== 0) return orderDiff;
  return a.display_order - b.display_order || a.name.localeCompare(b.name, 'es');
}

function dailyCategoryOrder(category: Category): number {
  const name = category.name.toLowerCase();
  if (name.includes('almuerzo')) return -1;
  if (name === 'contornos') return 900;
  if (name === 'bebidas') return 950;
  if (name === 'postres') return 1000;
  return category.display_order;
}

/** Regla única de "este plato admite contornos" (menú público y panel admin). */
export function canHaveSides(
  dish: Pick<Dish, 'category_id' | 'is_side_dish'>,
  categories: Category[]
): boolean {
  if (dish.is_side_dish) return false;
  const name = categories.find((c) => c.id === dish.category_id)?.name?.toLowerCase() ?? '';
  return !EXCLUDED_SIDE_CATEGORIES.includes(name);
}
