'use client';

import { useMemo } from 'react';
import {
  ArrowRight,
  Bike,
  CircleAlert,
  Clock3,
  ClipboardList,
  LayoutDashboard,
  PackageCheck,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  AdminSection,
  Category,
  Dish,
  Order,
  Promo,
  RateConfig,
  RestaurantSchedule,
} from '@/types/database';
import { formatBolivares, formatPrice } from '@/lib/utils';
import { isScheduleOpen } from '@/lib/schedule';

interface DashboardOverviewProps {
  categories: Category[];
  dishes: Dish[];
  promos: Promo[];
  orders: Order[];
  rateConfig: RateConfig;
  schedule: RestaurantSchedule;
  onNavigate: (section: AdminSection) => void;
}

function caracasDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((value) => value.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function formatOrderTime(createdAt: string): string {
  return new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(createdAt));
}

const STATUS_LABELS: Record<Order['status'], string> = {
  pending: 'Pendiente',
  paid: 'Pagada',
  preparing: 'Preparando',
  ready: 'Lista',
  dispatched: 'Despachada',
};

export function DashboardOverview({
  categories,
  dishes,
  promos,
  orders,
  rateConfig,
  schedule,
  onNavigate,
}: DashboardOverviewProps) {
  const todayKey = caracasDateKey(new Date());
  const summary = useMemo(() => {
    const ordersToday = orders.filter((order) => caracasDateKey(new Date(order.created_at)) === todayKey);
    const pendingOrders = orders.filter((order) => order.status === 'pending').length;
    const soldOutDishes = dishes.filter((dish) => !dish.is_available && !dish.is_side_dish).length;
    const activeDailyDishes = dishes.filter(
      (dish) => dish.is_available && dish.is_daily_menu && !dish.is_side_dish
    ).length;

    return {
      ordersToday,
      salesUsd: ordersToday.reduce((sum, order) => sum + order.total_usd, 0),
      salesBs: ordersToday.reduce((sum, order) => sum + (order.total_bs ?? 0), 0),
      pendingOrders,
      soldOutDishes,
      activeDailyDishes,
    };
  }, [dishes, orders, todayKey]);

  const recentOrders = useMemo(
    () => [...orders].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 6),
    [orders]
  );
  const open = isScheduleOpen(schedule);
  const todayLabel = new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-brand-primary">
            <LayoutDashboard className="size-4" aria-hidden />
            <span className="text-[10px] font-bold uppercase">Resumen de operación</span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold text-brand-light">Hoy en el restaurante</h2>
          <p className="mt-1 text-sm capitalize text-brand-light/45">{todayLabel}</p>
        </div>
        <span className="flex w-fit items-center gap-2 rounded-lg bg-white/[0.04] px-3 py-2 text-xs font-semibold ring-1 ring-white/10">
          <span className={`size-2 rounded-full ${open ? 'bg-emerald-400' : 'bg-red-400'}`} aria-hidden />
          {open ? 'Abierto ahora' : 'Cerrado ahora'}
        </span>
      </header>

      <section aria-label="Indicadores del día" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric
          label="Ventas de hoy"
          value={formatPrice(summary.salesUsd)}
          detail={summary.salesBs > 0 ? formatBolivares(summary.salesBs) : 'Sin órdenes hoy'}
          icon={TrendingUp}
        />
        <Metric
          label="Órdenes de hoy"
          value={String(summary.ordersToday.length)}
          detail={`${summary.ordersToday.filter((order) => order.pickup_type === 'delivery').length} delivery`}
          icon={ClipboardList}
        />
        <Metric
          label="Por atender"
          value={String(summary.pendingOrders)}
          detail="Órdenes pendientes"
          icon={Clock3}
          alert={summary.pendingOrders > 0}
        />
        <Metric
          label="Menú disponible"
          value={`${summary.activeDailyDishes} platos`}
          detail={summary.soldOutDishes > 0 ? `${summary.soldOutDishes} agotados` : 'Sin agotados'}
          icon={summary.soldOutDishes > 0 ? CircleAlert : PackageCheck}
          alert={summary.soldOutDishes > 0}
        />
      </section>

      <section aria-label="Accesos rápidos" className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-brand-light/45 uppercase">Accesos rápidos</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <QuickAction
            label="Ver órdenes en vivo"
            detail={`${summary.pendingOrders} pendientes`}
            icon={ClipboardList}
            onClick={() => onNavigate('orders')}
          />
          <QuickAction
            label="Gestionar menú"
            detail={`${categories.length} categorías · ${promos.filter((promo) => promo.is_active).length} promos activas`}
            icon={UtensilsCrossed}
            onClick={() => onNavigate('menu')}
          />
          <QuickAction
            label="Zonas de delivery"
            detail="Tarifas y actividad por zona"
            icon={Bike}
            onClick={() => onNavigate('delivery-zones')}
          />
        </div>
      </section>

      <section aria-labelledby="recent-orders-title" className="border-t border-white/[0.08] pt-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 id="recent-orders-title" className="font-heading text-sm font-bold text-brand-light">Órdenes recientes</h3>
            <p className="mt-0.5 text-xs text-brand-light/40">Últimas órdenes registradas</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            Historial
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </div>

        {recentOrders.length > 0 ? (
          <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
            {recentOrders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => onNavigate('orders')}
                className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-3 py-3 text-left transition-colors hover:bg-white/[0.035] sm:grid-cols-[minmax(7rem,1fr)_minmax(7rem,1.4fr)_auto_auto]"
              >
                <span className="font-heading text-xs font-bold text-brand-primary">
                  {order.order_number != null ? `#${String(order.order_number).padStart(4, '0')}` : formatOrderTime(order.created_at)}
                </span>
                <span className="min-w-0 truncate text-sm font-medium text-brand-light">
                  {order.customer_name?.trim() || 'Sin nombre'}
                </span>
                <span className="hidden text-xs text-brand-light/45 sm:block">
                  {order.pickup_type === 'delivery' ? `Delivery${order.delivery_zone ? ` · ${order.delivery_zone}` : ''}` : 'Retiro en tienda'}
                </span>
                <span className="text-right text-sm font-bold text-brand-light">{formatPrice(order.total_usd)}</span>
                <span className="col-span-2 text-[10px] text-brand-light/40 sm:hidden">
                  {STATUS_LABELS[order.status]} · {order.pickup_type === 'delivery' ? 'Delivery' : 'Tienda'} · {formatOrderTime(order.created_at)}
                </span>
                <span className="hidden text-right text-xs text-brand-light/40 sm:block">{STATUS_LABELS[order.status]}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="border-y border-white/[0.06] py-8 text-center text-sm text-brand-light/40">
            Aún no hay órdenes registradas.
          </p>
        )}
      </section>

      {rateConfig.effective && (
        <p className="text-right text-[10px] text-brand-light/30">
          Tasa aplicada a la venta de hoy: {formatBolivares(rateConfig.effective.rate)}/USD
        </p>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
  icon: Icon,
  alert = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof TrendingUp;
  alert?: boolean;
}) {
  return (
    <article className="min-w-0 border-l-2 border-brand-primary/45 bg-brand-dark/70 px-3.5 py-3 sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[10px] font-bold text-brand-light/45 uppercase">{label}</p>
        <Icon className={`size-4 shrink-0 ${alert ? 'text-amber-300' : 'text-brand-primary/70'}`} aria-hidden />
      </div>
      <p className="mt-2 truncate font-heading text-lg font-bold text-brand-light sm:text-xl">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-brand-light/40">{detail}</p>
    </article>
  );
}

function QuickAction({
  label,
  detail,
  icon: Icon,
  onClick,
}: {
  label: string;
  detail: string;
  icon: typeof ClipboardList;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 items-center gap-3 rounded-lg bg-white/[0.035] px-3.5 py-3 text-left ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.07] hover:ring-brand-primary/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-brand-light">{label}</span>
        <span className="mt-0.5 block truncate text-[10px] text-brand-light/40">{detail}</span>
      </span>
      <ArrowRight className="size-3.5 shrink-0 text-brand-light/30" aria-hidden />
    </button>
  );
}