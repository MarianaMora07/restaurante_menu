'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Search, ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import type { Category, DeliveryZone, Dish, Promo, RestaurantSchedule, UsdRateInfo } from '@/types/database';
import { siteConfig } from '@/config/site';
import { formatPrice } from '@/lib/utils';
import { CategoryTabs } from './CategoryTabs';
import { DishCard } from './DishCard';
import { DishModal } from './DishModal';
import { SideDishModal } from './SideDishModal';
import { MenuFooter } from './MenuFooter';
import { PromoCarousel } from './PromoCarousel';
import { PromoModal } from './PromoModal';
import { CartSheet } from './CartSheet';
import { CartProvider, useCart } from './CartContext';
import { createClient } from '@/lib/supabase/client';
import { RestaurantLogo } from '@/components/ui/RestaurantLogo';

interface MenuViewProps {
  categories: Category[];
  dishes: Dish[];
  promos?: Promo[];
  deliveryZones?: DeliveryZone[];
  rate?: UsdRateInfo | null;
  schedule?: RestaurantSchedule | null;
  onBack?: () => void;
}

interface DishGroup {
  id: string;
  name: string;
  dishes: Dish[];
}

export function MenuView(props: MenuViewProps) {
  return (
    <CartProvider>
      <MenuViewContent {...props} />
    </CartProvider>
  );
}

function MenuViewContent({
  categories,
  dishes,
  promos = [],
  deliveryZones = [],
  rate = null,
  schedule = null,
  onBack,
}: MenuViewProps) {
  const [activeCategory, setActiveCategory] = useState<string>(() =>
    dishes.some((dish) => dish.is_daily_menu) ? 'daily' : 'all'
  );
  const [liveDishes, setLiveDishes] = useState(dishes);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [selectedPromo, setSelectedPromo] = useState<Promo | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [sideDishTarget, setSideDishTarget] = useState<Dish | null>(null);
  const { count, total, addDishWithSides, lastAddEvent } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!lastAddEvent) return;
    // setTimeout(0) mantiene el setState fuera del cuerpo síncrono del effect.
    const show = setTimeout(() => setJustAdded(true), 0);
    const hide = setTimeout(() => setJustAdded(false), 1600);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [lastAddEvent]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel('public-menu-dishes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dishes' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const deletedId = (payload.old as { id: string }).id;
          setLiveDishes((current) => current.filter((dish) => dish.id !== deletedId));
          return;
        }

        const updatedDish = payload.new as Dish;
        setLiveDishes((current) =>
          [...current.filter((dish) => dish.id !== updatedDish.id), updatedDish].sort((a, b) =>
            a.name.localeCompare(b.name, 'es')
          )
        );
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const availableSides = useMemo(
    () => liveDishes.filter((d) => d.is_side_dish && d.is_available),
    [liveDishes]
  );

  const dailySides = useMemo(
    () => liveDishes.filter((d) => d.is_side_dish && d.is_daily_menu && d.is_available),
    [liveDishes]
  );

  const EXCLUDED_SIDE_CATEGORIES = ['bebidas', 'postres'];

  const dishCategoryName = (dish: Dish) =>
    categories.find((c) => c.id === dish.category_id)?.name?.toLowerCase() ?? '';

  const canHaveSides = (dish: Dish) =>
    !dish.is_side_dish && !EXCLUDED_SIDE_CATEGORIES.includes(dishCategoryName(dish));

  const groups = useMemo<DishGroup[]>(() => {
    if (activeCategory === 'daily') {
      const mainDishes = liveDishes.filter((d) => d.is_daily_menu && !d.is_side_dish);
      const sideDishes = dailySides;
      const result: DishGroup[] = [];

      const grouped = new Map<string, { name: string; dishes: Dish[] }>();
      for (const dish of mainDishes) {
        const cat = categories.find((c) => c.id === dish.category_id);
        const key = cat?.id ?? 'other';
        const entry = grouped.get(key) ?? { name: cat?.name ?? 'Otros', dishes: [] };
        entry.dishes.push(dish);
        grouped.set(key, entry);
      }
      const categoryOrder = ['contornos', 'bebidas', 'postres'];
      const sortedKeys = Array.from(grouped.keys()).sort((a, b) => {
        const aCat = categories.find((c) => c.id === a);
        const bCat = categories.find((c) => c.id === b);
        if (aCat && bCat) {
          const aIdx = categoryOrder.indexOf(aCat.name.toLowerCase());
          const bIdx = categoryOrder.indexOf(bCat.name.toLowerCase());
          if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
          if (aIdx !== -1) return 1;
          if (bIdx !== -1) return 1;
          return aCat.display_order - bCat.display_order;
        }
        return 0;
      });
      for (const key of sortedKeys) {
        const entry = grouped.get(key)!;
        result.push({ id: `daily-${key}`, name: entry.name, dishes: entry.dishes });
      }

      if (sideDishes.length > 0) result.push({ id: 'daily-sides', name: 'Contornos del Día', dishes: sideDishes });
      return result;
    }
    if (activeCategory !== 'all') {
      const category = categories.find((c) => c.slug === activeCategory);
      return category
        ? [
            {
              id: category.id,
              name: category.name,
              dishes: liveDishes.filter(
                (dish) => dish.category_id === category.id && !dish.is_side_dish
              ),
            },
          ]
        : [];
    }
    return categories
      .map((category) => ({
        id: category.id,
        name: category.name,
        dishes: liveDishes.filter(
          (dish) => dish.category_id === category.id && !dish.is_side_dish
        ),
      }))
      .filter((group) => group.dishes.length > 0);
  }, [activeCategory, categories, liveDishes, dailySides]);

  const filteredGroups = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('es');
    if (!query) return groups;

    return groups
      .map((group) => {
        const categoryMatches = group.name.toLocaleLowerCase('es').includes(query);
        const matchingDishes = categoryMatches
          ? group.dishes
          : group.dishes.filter((dish) => {
              const searchableText = [dish.name, dish.description ?? '', ...dish.ingredients]
                .join(' ')
                .toLocaleLowerCase('es');
              return searchableText.includes(query);
            });
        return { ...group, dishes: matchingDishes };
      })
      .filter((group) => group.dishes.length > 0);
  }, [groups, searchQuery]);

  const searchResultCount = filteredGroups.reduce((count, group) => count + group.dishes.length, 0);

  const visiblePromos = useMemo(
    () => promos.filter((p) => p.is_active).slice(0, 8),
    [promos]
  );

  return (
    <div className="flex min-h-dvh flex-col bg-brand-darker">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-brand-darker/95 shadow-elevated backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 font-heading text-xs font-semibold text-brand-light/75 ring-1 ring-white/10 transition-colors hover:bg-white/[0.06] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:gap-2 sm:px-3 sm:text-sm"
            >
              <ArrowLeft className="size-4" aria-hidden />
              <span className="sm:hidden">Inicio</span>
              <span className="hidden sm:inline">Volver al inicio</span>
            </button>
          ) : (
            <span />
          )}
          <div className="flex min-w-0 items-center gap-2">
            <RestaurantLogo className="h-11 w-14" alt="" />
            <span className="min-w-0 truncate text-right font-display text-sm font-bold text-brand-light/85 sm:text-base">
              <span className="sm:hidden">{siteConfig.name.split(/\s+/)[0]}</span>
              <span className="hidden sm:inline">{siteConfig.name}</span>
            </span>
          </div>
        </div>
        <CategoryTabs
          categories={categories}
          activeCategory={activeCategory}
          onSelect={setActiveCategory}
        />
        <div
          aria-hidden
          className="mx-auto h-px max-w-5xl bg-gradient-to-r from-transparent via-brand-primary/30 to-transparent"
        />
      </header>

      <main
        id="menu"
        className="mx-auto w-full max-w-5xl scroll-mt-28 flex-1 px-4 pt-6 pb-24 sm:px-6 sm:pt-8"
      >
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="sr-only" htmlFor="public-menu-search">Buscar platos</label>
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-brand-light/35" aria-hidden />
            <input
              id="public-menu-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar platos o ingredientes"
              autoComplete="off"
              className="h-11 w-full rounded-xl border border-white/10 bg-brand-dark/75 pr-10 pl-10 text-sm text-brand-light placeholder:text-brand-light/35 transition-colors focus:border-brand-primary/60 focus:outline-none focus:ring-2 focus:ring-brand-primary/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-brand-light/40 transition-colors hover:bg-white/[0.08] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-brand-primary"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <p aria-live="polite" className="text-xs text-brand-light/40 sm:text-right">
              {searchResultCount} {searchResultCount === 1 ? 'resultado' : 'resultados'}
            </p>
          )}
        </div>

        {visiblePromos.length > 0 && !searchQuery.trim() && (
          <section aria-label="Promociones vigentes" className="mb-10 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-bold text-brand-light sm:text-xl">Promociones</h2>
              <span
                aria-hidden
                className="h-px flex-1 bg-gradient-to-r from-brand-accent/50 to-transparent"
              />
            </div>
            <PromoCarousel promos={visiblePromos} onSelect={setSelectedPromo} />
          </section>
        )}

        {filteredGroups.length > 0 ? (
          <div className="flex flex-col gap-12">
            {filteredGroups.map((group) => (
              <motion.section
                key={`${activeCategory}-${group.id}`}
                aria-label={group.name}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col gap-5"
              >
                <div className="flex items-center gap-3">
                  <h2 className="font-display text-2xl font-bold text-brand-light sm:text-3xl">
                    {group.name}
                  </h2>
                  <span
                    aria-hidden
                    className="h-px flex-1 bg-gradient-to-r from-brand-primary/45 to-transparent"
                  />
                  <span className="rounded-full bg-white/[0.04] px-2.5 py-1 font-heading text-[11px] font-semibold text-brand-light/40 ring-1 ring-white/[0.06]">
                    {group.dishes.length}{' '}
                    {group.dishes.length === 1 ? 'plato' : 'platos'}
                  </span>
                </div>
                <div className="-mx-4 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-4 pt-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pt-0 sm:pb-0 lg:grid-cols-3">
                  {group.dishes.map((dish) => (
                    <DishCard
                      key={dish.id}
                      dish={dish}
                      rate={rate}
                      onOpen={setSelectedDish}
                      viewOnly={dish.is_side_dish}
                      onRequestAdd={(d) => {
                        if (canHaveSides(d)) setSideDishTarget(d);
                        else addDishWithSides(d, []);
                      }}
                    />
                  ))}
                </div>
              </motion.section>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-24 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-white/[0.04] ring-1 ring-white/8">
              <UtensilsCrossed className="size-7 text-brand-light/25" aria-hidden />
            </span>
            <p className="text-sm font-medium text-brand-light/50">
              {searchQuery.trim()
                ? `No encontramos platos que coincidan con “${searchQuery.trim()}”.`
                : 'No hay platos disponibles en esta categoría.'}
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-brand-primary ring-1 ring-brand-primary/25 transition-colors hover:bg-brand-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                Limpiar búsqueda
              </button>
            )}
          </div>
        )}
      </main>

      <MenuFooter schedule={schedule} onBack={onBack} />

      {count > 0 && !isCartOpen && (
        <div className="fixed right-4 bottom-5 z-40 flex flex-col items-end gap-3">
          {/* Toast de confirmación */}
          <AnimatePresence>
            {justAdded && (
              <motion.div
                key={lastAddEvent?.id}
                initial={{ opacity: 0, y: 16, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                aria-live="polite"
                aria-atomic="true"
                className="pointer-events-none flex max-w-[min(20rem,calc(100vw-2rem))] items-center gap-2.5 rounded-2xl bg-brand-dark/95 py-2.5 pr-4 pl-3 font-heading text-xs font-bold text-brand-light ring-1 ring-brand-primary/40 shadow-elevated backdrop-blur-md"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-primary/15 ring-1 ring-brand-primary/30">
                  <CheckCircle2 className="size-4 text-brand-primary" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-brand-light">{lastAddEvent?.name}</span>
                  <span className="mt-0.5 block text-[10px] font-semibold text-brand-primary/80">Agregado al pedido</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            {/* Anillo expansivo al agregar */}
            <AnimatePresence>
              {justAdded && (
                <motion.span
                  aria-hidden
                  initial={{ opacity: 0.65, scale: 1 }}
                  animate={{ opacity: 0, scale: 1.6 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-brand-primary"
                />
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              onClick={() => setIsCartOpen(true)}
              initial={{ scale: 0.5, opacity: 0, y: 24 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="flex items-center gap-2.5 rounded-full bg-gradient-to-r from-brand-accent to-brand-primary py-2.5 pr-5 pl-4 font-heading text-sm font-bold text-brand-darker shadow-glow-accent transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-darker"
            >
              <motion.span
                animate={
                  justAdded
                    ? { rotate: [0, -14, 12, -8, 6, 0], scale: [1, 1.3, 1] }
                    : { rotate: 0, scale: 1 }
                }
                transition={{ duration: 0.55 }}
                className="flex"
              >
                <ShoppingBag className="size-5" aria-hidden />
              </motion.span>
              <span className="flex flex-col leading-none">
                <span className="flex items-center gap-1.5">
                  <span className="relative flex h-4 min-w-4 justify-center overflow-hidden tabular-nums">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={count}
                        initial={{ y: -14, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 14, opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="flex items-center"
                      >
                        {count}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  {count === 1 ? 'plato' : 'platos'}
                </span>
                <span className="mt-1 text-[11px] font-semibold opacity-80">{formatPrice(total)}</span>
              </span>
            </motion.button>
          </div>
        </div>
      )}

      <DishModal
        dish={selectedDish ? liveDishes.find((dish) => dish.id === selectedDish.id) ?? null : null}
        rate={rate}
        onClose={() => setSelectedDish(null)}
        onRequestAdd={(d) => {
          if (canHaveSides(d)) {
            setSelectedDish(null);
            setSideDishTarget(d);
          } else {
            addDishWithSides(d, []);
            setSelectedDish(null);
          }
        }}
      />
      <PromoModal promo={selectedPromo} onClose={() => setSelectedPromo(null)} />
      {isCartOpen && (
        <CartSheet
          rate={rate}
          deliveryZones={deliveryZones.filter((zone) => zone.is_active !== false)}
          onClose={() => setIsCartOpen(false)}
        />
      )}
      {sideDishTarget && liveDishes.find((dish) => dish.id === sideDishTarget.id)?.is_available && (
        <SideDishModal
          dish={liveDishes.find((dish) => dish.id === sideDishTarget.id)!}
          availableSides={availableSides}
          onConfirm={(sides) => {
            const currentDish = liveDishes.find((dish) => dish.id === sideDishTarget.id);
            if (currentDish?.is_available) addDishWithSides(currentDish, sides);
            setSideDishTarget(null);
          }}
          onSkip={() => {
            const currentDish = liveDishes.find((dish) => dish.id === sideDishTarget.id);
            if (currentDish?.is_available) addDishWithSides(currentDish, []);
            setSideDishTarget(null);
          }}
        />
      )}
    </div>
  );
}
