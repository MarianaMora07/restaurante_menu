'use client';

import { useMemo, useState } from 'react';
import { Bike, Building2, ClipboardList, FileText, MapPin, Search, X } from 'lucide-react';
import type { Order } from '@/types/database';
import {
  addCaracasDays,
  caracasDateKey,
  caracasDayFromInput,
  caracasEndOfDay,
  caracasStartOfDay,
  getCaracasNow,
} from '@/lib/schedule';
import { cn, formatBolivares, formatPrice } from '@/lib/utils';

interface HistorySectionProps {
  orders: Order[];
}

type FilterPeriod = 'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom';
type FulfillmentFilter = 'all' | 'tienda' | 'delivery';

const PERIODS: { value: FilterPeriod; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'week', label: 'Esta semana' },
  { value: 'month', label: 'Este mes' },
  { value: 'all', label: 'Todo' },
  { value: 'custom', label: 'Rango personalizado' },
];

const caracasDate = new Intl.DateTimeFormat('es-VE', {
  timeZone: 'America/Caracas',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const caracasPeriod = new Intl.DateTimeFormat('es-VE', {
  timeZone: 'America/Caracas',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const caracasTime = new Intl.DateTimeFormat('es-VE', {
  timeZone: 'America/Caracas',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function getDateRange(
  period: FilterPeriod,
  customFrom: string,
  customTo: string
): { from: Date; to: Date } {
  const now = new Date();
  const today = caracasStartOfDay(now);

  switch (period) {
    case 'today':
      return { from: today, to: caracasEndOfDay(now) };
    case 'yesterday': {
      const yesterday = addCaracasDays(now, -1);
      return { from: yesterday, to: caracasEndOfDay(yesterday) };
    }
    case 'week': {
      const { day } = getCaracasNow(now);
      return { from: addCaracasDays(now, -day), to: caracasEndOfDay(now) };
    }
    case 'month': {
      const [year, month] = caracasDateKey(now).split('-').map(Number);
      return {
        from: new Date(Date.UTC(year, month - 1, 1, 4, 0, 0, 0)),
        to: caracasEndOfDay(now),
      };
    }
    case 'custom': {
      const from = (customFrom && caracasDayFromInput(customFrom)) || today;
      const toDate = (customTo && caracasDayFromInput(customTo)) || now;
      return { from, to: caracasEndOfDay(toDate) };
    }
    case 'all':
    default:
      return { from: new Date(0), to: caracasEndOfDay(now) };
  }
}

function formatPeriodLabel(from: Date, to: Date): string {
  return `${caracasPeriod.format(from)} – ${caracasPeriod.format(to)}`;
}

function groupByDate(orders: Order[]): Map<string, Order[]> {
  const map = new Map<string, Order[]>();

  for (const order of orders) {
    const key = caracasDate.format(new Date(order.created_at));
    const list = map.get(key) ?? [];
    list.push(order);
    map.set(key, list);
  }

  return map;
}

function formatTime(iso: string): string {
  return caracasTime.format(new Date(iso));
}

function formatDate(iso: string): string {
  return caracasPeriod.format(new Date(iso));
}

export function HistorySection({ orders }: HistorySectionProps) {
  const [period, setPeriod] = useState<FilterPeriod>('today');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [search, setSearch] = useState('');
  const [fulfillment, setFulfillment] = useState<FulfillmentFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const { from, to } = useMemo(
    () => getDateRange(period, customFrom, customTo),
    [period, customFrom, customTo]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es');
    return orders
      .filter((o) => {
        const d = new Date(o.created_at);
        if (d < from || d > to) return false;
        if (fulfillment !== 'all' && o.pickup_type !== fulfillment) return false;
        if (!query) return true;

        const orderNumber = o.order_number == null
          ? ''
          : `${o.order_number} ${String(o.order_number).padStart(4, '0')}`;
        const searchableText = [
          orderNumber,
          o.customer_name ?? '',
          o.delivery_zone ?? '',
          o.delivery_reference ?? '',
          ...o.items.flatMap((item) => [
            item.name,
            item.note ?? '',
            ...(item.sideDishes ?? []).map((side) => side.name),
          ]),
        ].join(' ').toLocaleLowerCase('es');
        return searchableText.includes(query);
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [orders, from, to, search, fulfillment]);

  const stats = useMemo(() => {
    let totalUsd = 0;
    let totalBs = 0;
    let deliveryCount = 0;
    let tiendaCount = 0;

    for (const o of filtered) {
      totalUsd += o.total_usd;
      totalBs += o.total_bs ?? 0;
      if (o.pickup_type === 'delivery') deliveryCount++;
      else tiendaCount++;
    }

    return { totalUsd, totalBs, deliveryCount, tiendaCount };
  }, [filtered]);

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);

  async function handleDownloadPdf() {
    if (filtered.length === 0) return;
    setIsGeneratingPdf(true);
    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
      ]);

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      doc.setFontSize(16);
      doc.text('Reporte de Ventas', pageWidth / 2, 15, { align: 'center' });
      doc.setFontSize(10);
      doc.text(formatPeriodLabel(from, to), pageWidth / 2, 22, { align: 'center' });
      doc.setFontSize(9);
      doc.text(`Total: ${formatPrice(stats.totalUsd)} | BS: ${formatBolivares(stats.totalBs)} | Tienda: ${stats.tiendaCount} | Delivery: ${stats.deliveryCount}`, pageWidth / 2, 28, { align: 'center' });

      const rows: string[][] = [];
      for (const order of filtered) {
        const items = order.items.map((it) => `${it.quantity}x ${it.name}`).join(', ');
        const sides = order.items.flatMap((it) => it.sideDishes ?? []).map((s) => s.name);
        const sidesStr = sides.length > 0 ? ` + ${sides.join(', ')}` : '';
        rows.push([
          order.order_number != null ? `#${String(order.order_number).padStart(4, '0')}` : '-',
          formatDate(order.created_at),
          formatTime(order.created_at),
          order.customer_name?.trim() || 'Sin nombre',
          order.pickup_type === 'delivery' ? `Delivery${order.delivery_zone ? ` (${order.delivery_zone})` : ''}` : 'Tienda',
          items + sidesStr,
          formatPrice(order.total_usd),
          order.total_bs != null ? formatBolivares(order.total_bs) : '-',
        ]);
      }

      autoTable(doc, {
        startY: 33,
        head: [['#', 'Fecha', 'Hora', 'Cliente', 'Tipo', 'Detalle', 'USD', 'BS']],
        body: rows,
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [242, 174, 46], textColor: [38, 1, 1] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { left: 10, right: 10 },
      });

      doc.save(`reporte-ventas-${caracasDateKey(new Date())}.pdf`);
    } catch (err) {
      console.error('Error generando PDF:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <h2 className="font-heading text-sm font-bold tracking-[0.16em] text-brand-light/50 uppercase">
          Historial de Pedidos
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                period === p.value
                  ? 'bg-brand-primary text-brand-darker'
                  : 'bg-white/[0.06] text-brand-light/50 hover:bg-white/[0.1]'
              )}
            >
              {p.label}
            </button>
          ))}
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="flex items-center gap-1.5 rounded-lg bg-brand-accent/15 px-3 py-1.5 text-xs font-semibold text-brand-primary transition-all hover:bg-brand-accent/25 disabled:opacity-50"
            >
              <FileText className="size-3.5" aria-hidden />
              {isGeneratingPdf ? 'Generando...' : 'Descargar reporte'}
            </button>
          )}
        </div>
      </div>

      {period === 'custom' && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-semibold tracking-wider text-brand-light/40 uppercase">
              Desde
            </span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-lg bg-white/[0.06] px-3 py-1.5 text-xs text-brand-light ring-1 ring-white/10 focus:outline-none focus:ring-brand-primary/50"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-semibold tracking-wider text-brand-light/40 uppercase">
              Hasta
            </span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-lg bg-white/[0.06] px-3 py-1.5 text-xs text-brand-light ring-1 ring-white/10 focus:outline-none focus:ring-brand-primary/50"
            />
          </label>
        </div>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand-light/35" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar folio, cliente o plato"
            aria-label="Buscar órdenes"
            className="h-10 w-full rounded-lg border border-white/10 bg-brand-dark/70 pr-10 pl-9 text-xs text-brand-light placeholder:text-brand-light/35 focus:border-brand-primary/50 focus:outline-none focus:ring-2 focus:ring-brand-primary/10 [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-brand-light/40 hover:bg-white/[0.07] hover:text-brand-light"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>

        <div className="flex w-fit items-center gap-1 rounded-lg border border-white/10 bg-brand-dark/60 p-1" aria-label="Filtrar por modalidad">
          {([
            { value: 'all', label: 'Todas' },
            { value: 'tienda', label: 'Tienda' },
            { value: 'delivery', label: 'Delivery' },
          ] as const).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={fulfillment === option.value}
              onClick={() => setFulfillment(option.value)}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors',
                fulfillment === option.value
                  ? 'bg-brand-primary/15 text-brand-primary'
                  : 'text-brand-light/45 hover:text-brand-light'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-[11px] font-medium text-brand-light/35">
        {formatPeriodLabel(from, to)} · {filtered.length} {filtered.length === 1 ? 'orden' : 'órdenes'}
      </p>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl bg-brand-dark p-3 ring-1 ring-brand-primary/20">
          <p className="font-heading text-[10px] font-semibold tracking-wider text-brand-light/40 uppercase">
            Total USD
          </p>
          <p className="mt-1 text-lg font-bold text-brand-light">
            {formatPrice(stats.totalUsd)}
          </p>
        </div>
        <div className="rounded-xl bg-brand-dark p-3 ring-1 ring-brand-primary/20">
          <p className="font-heading text-[10px] font-semibold tracking-wider text-brand-light/40 uppercase">
            Total BS
          </p>
          <p className="mt-1 text-lg font-bold text-brand-light">
            {formatBolivares(stats.totalBs)}
          </p>
        </div>
        <div className="rounded-xl bg-brand-dark p-3 ring-1 ring-brand-primary/20">
          <p className="font-heading text-[10px] font-semibold tracking-wider text-brand-light/40 uppercase">
            En Tienda
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-brand-light">
            <Building2 className="size-4 text-brand-primary/60" aria-hidden />
            {stats.tiendaCount}
          </p>
        </div>
        <div className="rounded-xl bg-brand-dark p-3 ring-1 ring-brand-primary/20">
          <p className="font-heading text-[10px] font-semibold tracking-wider text-brand-light/40 uppercase">
            Delivery
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-brand-light">
            <Bike className="size-4 text-brand-primary/60" aria-hidden />
            {stats.deliveryCount}
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/10 py-14 text-center">
          <ClipboardList className="size-8 text-brand-light/15" aria-hidden />
          <p className="text-sm font-medium text-brand-light/40">
            No hay pedidos en este periodo.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {Array.from(grouped.entries()).map(([dateLabel, dateOrders]) => (
            <div key={dateLabel}>
              <h3 className="mb-2.5 text-[11px] font-semibold tracking-[0.16em] text-brand-light/35 uppercase">
                {dateLabel}
              </h3>
              <div className="flex flex-col gap-2">
                {dateOrders.map((order) => {
                  const isExpanded = expandedId === order.id;
                  return (
                    <div
                      key={order.id}
                      className="rounded-xl bg-brand-dark ring-1 ring-brand-primary/20"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : order.id)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
                      >
                        <span className="hidden shrink-0 text-xs font-semibold text-brand-light/40 sm:inline">
                          {formatTime(order.created_at)}
                        </span>
                        {order.order_number != null && (
                          <span className="shrink-0 rounded-md bg-brand-primary/15 px-1.5 py-0.5 font-heading text-[11px] font-bold text-brand-primary ring-1 ring-brand-primary/25">
                            #{String(order.order_number).padStart(4, '0')}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-brand-light">
                          {order.customer_name?.trim() || 'Sin nombre'}
                        </span>
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            order.pickup_type === 'delivery'
                              ? 'bg-brand-primary/15 text-brand-primary'
                              : 'bg-white/[0.08] text-brand-light/50'
                          )}
                        >
                          {order.pickup_type === 'delivery' ? 'Delivery' : 'Tienda'}
                        </span>
                        {order.pickup_type === 'delivery' && order.delivery_zone && (
                          <span className="hidden shrink-0 items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-brand-light/50 sm:flex">
                            <MapPin className="size-2.5" aria-hidden />
                            {order.delivery_zone}
                          </span>
                        )}
                        <span className="shrink-0 text-sm font-bold text-brand-light">
                          {formatPrice(order.total_usd)}
                        </span>
                        {order.total_bs != null && (
                          <span className="hidden shrink-0 text-xs text-brand-light/40 sm:inline">
                            {formatBolivares(order.total_bs)}
                          </span>
                        )}
                      </button>

                      {isExpanded && (
                        <div className="border-t border-white/[0.06] px-4 py-3">
                          <ul className="flex flex-col gap-2">
                            {order.items.map((item, idx) => (
                              <li key={idx} className="flex flex-col gap-0.5">
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-brand-light/80">
                                    {item.quantity}x {item.name}
                                  </span>
                                  <span className="font-medium text-brand-light">
                                    {formatPrice((item.price + (item.sideDishes?.reduce((sum, side) => sum + side.price, 0) ?? 0)) * item.quantity)}
                                  </span>
                                </div>
                                {item.sideDishes && item.sideDishes.length > 0 && (
                                  <div className="flex flex-col gap-0.5 pl-4">
                                    {item.sideDishes.map((sd, si) => (
                                      <span key={si} className="text-xs text-brand-light/40">
                                        + {sd.name} ({formatPrice(sd.price * item.quantity)})
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {item.note?.trim() && (
                                  <p className="pl-4 text-xs italic text-brand-light/30">
                                    {item.note}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                          {order.rate_usd && (
                            <p className="mt-2 border-t border-white/[0.06] pt-2 text-[11px] text-brand-light/30">
                              Tasa: {formatBolivares(order.rate_usd)}/USD
                            </p>
                          )}
                          {order.delivery_zone && (order.delivery_cost ?? 0) > 0 && (
                            <p className="text-[11px] text-brand-light/30">
                              Delivery {order.delivery_zone}: +{formatPrice(order.delivery_cost!)}
                            </p>
                          )}
                          {order.pickup_type === 'delivery' && order.delivery_reference?.trim() && (
                            <p className="text-[11px] text-brand-light/30">
                              Referencia: {order.delivery_reference}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
