'use client';

import { useState, useCallback, useEffect, useOptimistic, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import type { Category, DeliveryZone, Dish, Order, Promo, RateConfig, RestaurantSchedule, AdminSection } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { playDeleteChime, playNewOrderChime, playStatusChime, primeAudio } from '@/lib/notify-sound';
import { toggleDailyMenu, toggleDishAvailability } from '@/app/actions/dishes';
import { togglePromoActive } from '@/app/actions/promos';
import { AdminSidebar, sectionTitles } from './AdminSidebar';
import { DashboardOverview } from './DashboardOverview';
import { MenuSection } from './MenuSection';
import { ContornosSection } from './ContornosSection';
import { PromosSection } from './PromosSection';
import { CategoriesSection } from './CategoriesSection';
import { DailyMenuSection } from './DailyMenuSection';
import { DeliveryZonesCard } from './DeliveryZonesCard';
import { HistorySection } from './HistorySection';
import { OrdersLiveSection } from './OrdersLiveSection';
import { NewOrderNotifications } from './NewOrderNotifications';
import { RateSettingsCard } from './RateSettingsCard';
import { ScheduleSection } from './ScheduleSection';

interface AdminLayoutProps {
  categories: Category[];
  dishes: Dish[];
  promos: Promo[];
  orders: Order[];
  deliveryZones: DeliveryZone[];
  rateConfig: RateConfig;
  schedule: RestaurantSchedule;
  menuTemplate: string | null;
}

type DishFlag = { type: 'dish'; id: string; field: 'is_available' | 'is_daily_menu'; value: boolean };
type PromoFlag = { type: 'promo'; id: string; value: boolean };

export function AdminLayout({ categories, dishes, promos, orders: initialOrders, deliveryZones, rateConfig, schedule, menuTemplate }: AdminLayoutProps) {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Fuente única de verdad de órdenes en vivo: alimenta dashboard, órdenes,
  // historial y zonas desde un solo canal (ver efecto más abajo).
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [newOrder, setNewOrder] = useState<Order | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());

  const [optimisticDishes, applyDishOptimistic] = useOptimistic(
    dishes,
    (state, update: DishFlag) =>
      state.map((d) => (d.id === update.id ? { ...d, [update.field]: update.value } : d))
  );

  const [optimisticPromos, applyPromoOptimistic] = useOptimistic(
    promos,
    (state, update: PromoFlag) =>
      state.map((p) => (p.id === update.id ? { ...p, is_active: update.value } : p))
  );

  const handleDishToggle = useCallback(
    (dishId: string, field: 'is_available' | 'is_daily_menu', value: boolean, action: typeof toggleDishAvailability) => {
      setError(null);
      startTransition(async () => {
        applyDishOptimistic({ type: 'dish', id: dishId, field, value });
        const result = await action(dishId, value);
        if (!result.success) setError(result.error ?? 'Error al actualizar plato.');
      });
    },
    [applyDishOptimistic]
  );

  const handlePromoToggle = useCallback(
    (promoId: string, value: boolean) => {
      setError(null);
      startTransition(async () => {
        applyPromoOptimistic({ type: 'promo', id: promoId, value });
        const result = await togglePromoActive(promoId, value);
        if (!result.success) setError(result.error ?? 'Error al actualizar promoción.');
      });
    },
    [applyPromoOptimistic]
  );

  const handleOrderUpdated = useCallback((order: Order) => {
    setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
  }, []);

  const handleOrderRemoved = useCallback((orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    playDeleteChime(orderId);
  }, []);

  const dismissNewOrder = useCallback(() => setNewOrder(null), []);

  // Canal único de órdenes: INSERT (lista + toast + chime), UPDATE (lista +
  // chime de estado venga de donde venga) y DELETE. El navegador solo permite
  // audio tras un gesto del usuario en la pestaña.
  useEffect(() => {
    const gestures = ['pointerdown', 'keydown'] as const;
    gestures.forEach((g) => window.addEventListener(g, primeAudio));

    const supabase = createClient();
    const channel = supabase
      .channel('orders-admin')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const order = payload.new as Order;
            setOrders((prev) => (prev.some((o) => o.id === order.id) ? prev : [order, ...prev]));
            setNewOrder(order);
            setNewIds((prev) => new Set(prev).add(order.id));
            setTimeout(() => {
              setNewIds((prev) => {
                const next = new Set(prev);
                next.delete(order.id);
                return next;
              });
            }, 3000);
            playNewOrderChime();
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as Order;
            setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
            playStatusChime();
          } else if (payload.eventType === 'DELETE') {
            const { id } = payload.old as { id: string };
            setOrders((prev) => prev.filter((o) => o.id !== id));
            playDeleteChime(id);
          }
        }
      )
      .subscribe();

    return () => {
      gestures.forEach((g) => window.removeEventListener(g, primeAudio));
      supabase.removeChannel(channel);
    };
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh bg-brand-darker">
      <AdminSidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onLogout={handleLogout}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/5 bg-brand-darker/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú"
            className="rounded-xl p-2 text-brand-light/60 transition-colors hover:bg-white/[0.07] hover:text-brand-light"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <h1 className="truncate font-heading text-sm font-bold text-brand-light">
            {sectionTitles[activeSection]}
          </h1>
        </header>

        {/* Content */}
        <main className="w-full max-w-3xl flex-1 px-4 pb-16 pt-6 lg:px-8 lg:pt-8">
          <div className="hidden lg:block mb-6">
            <h1 className="font-heading text-xl font-bold tracking-tight text-brand-light">
              {sectionTitles[activeSection]}
            </h1>
          </div>

          <ContentRouter
            activeSection={activeSection}
            categories={categories}
            dishes={optimisticDishes}
            promos={optimisticPromos}
            orders={orders}
            newIds={newIds}
            deliveryZones={deliveryZones}
            rateConfig={rateConfig}
            schedule={schedule}
            menuTemplate={menuTemplate}
            isPending={isPending}
            onDishToggle={handleDishToggle}
            onPromoToggle={handlePromoToggle}
            onOrderUpdated={handleOrderUpdated}
            onOrderRemoved={handleOrderRemoved}
            onNavigate={setActiveSection}
          />
        </main>
      </div>

      {/* Notificación en vivo de órdenes nuevas (toast + sonido) */}
      <NewOrderNotifications order={newOrder} onDismiss={dismissNewOrder} onNavigate={setActiveSection} />

      {/* Error toast */}
      {error && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-red-600 px-4 py-3 text-sm font-medium text-white shadow-lg animate-slide-up"
        >
          <span className="truncate">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Descartar"
            className="shrink-0 rounded-full p-1 transition-colors hover:bg-red-500"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

interface ContentRouterProps {
  activeSection: AdminSection;
  categories: Category[];
  dishes: Dish[];
  promos: Promo[];
  orders: Order[];
  newIds: Set<string>;
  deliveryZones: DeliveryZone[];
  rateConfig: RateConfig;
  schedule: RestaurantSchedule;
  menuTemplate: string | null;
  isPending: boolean;
  onDishToggle: (dishId: string, field: 'is_available' | 'is_daily_menu', value: boolean, action: typeof toggleDishAvailability) => void;
  onPromoToggle: (promoId: string, value: boolean) => void;
  onOrderUpdated: (order: Order) => void;
  onOrderRemoved: (orderId: string) => void;
  onNavigate: (section: AdminSection) => void;
}

function ContentRouter({
  activeSection,
  categories,
  dishes,
  promos,
  orders,
  newIds,
  deliveryZones,
  rateConfig,
  schedule,
  menuTemplate,
  isPending,
  onDishToggle,
  onPromoToggle,
  onOrderUpdated,
  onOrderRemoved,
  onNavigate,
}: ContentRouterProps) {
  switch (activeSection) {
    case 'dashboard':
      return (
        <DashboardOverview
          categories={categories}
          dishes={dishes}
          promos={promos}
          orders={orders}
          rateConfig={rateConfig}
          schedule={schedule}
          onNavigate={onNavigate}
        />
      );
    case 'menu':
      return (
        <MenuSection
          categories={categories}
          dishes={dishes}
          rate={rateConfig.effective}
          isPending={isPending}
          onToggleAvailability={(id, v) => onDishToggle(id, 'is_available', v, toggleDishAvailability)}
          onToggleDailyMenu={(id, v) => onDishToggle(id, 'is_daily_menu', v, toggleDailyMenu)}
        />
      );
    case 'contornos':
      return (
        <ContornosSection
          categories={categories}
          dishes={dishes}
          rate={rateConfig.effective}
          isPending={isPending}
          onToggleAvailability={(id, v) => onDishToggle(id, 'is_available', v, toggleDishAvailability)}
          onToggleDailyMenu={(id, v) => onDishToggle(id, 'is_daily_menu', v, toggleDailyMenu)}
        />
      );
    case 'rate':
      return (
        <RateSettingsCard
          key={`${rateConfig.settings.mode}-${rateConfig.settings.adjustPercent}`}
          settings={rateConfig.settings}
          bcv={rateConfig.bcv}
        />
      );
    case 'promos':
      return (
        <PromosSection
          promos={promos}
          isPending={isPending}
          onToggleActive={onPromoToggle}
        />
      );
    case 'categories':
      return <CategoriesSection categories={categories} />;
    case 'daily-menu':
      return <DailyMenuSection categories={categories} dishes={dishes} rate={rateConfig.effective} menuTemplate={menuTemplate} />;
    case 'history':
      return <HistorySection orders={orders} />;
    case 'orders':
      return <OrdersLiveSection orders={orders} newIds={newIds} onOrderUpdated={onOrderUpdated} onOrderRemoved={onOrderRemoved} />;
    case 'delivery-zones':
      return <DeliveryZonesCard zones={deliveryZones} orders={orders} />;
    case 'schedule':
      return <ScheduleSection schedule={schedule} />;
  }
}
