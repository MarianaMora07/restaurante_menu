'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bike, Building2, CheckCircle2, Clock, ChefHat, Loader2, MapPin, Package, Printer, Send, Trash2 } from 'lucide-react';
import type { Order, OrderStatus } from '@/types/database';
import { deleteOrder, updateOrderStatus } from '@/app/actions/orders';
import { siteConfig } from '@/config/site';
import { cn, formatBolivares, formatPrice } from '@/lib/utils';
import { RestaurantLogo } from '@/components/ui/RestaurantLogo';

interface OrdersLiveSectionProps {
  orders: Order[];
  newIds: Set<string>;
  onOrderUpdated: (order: Order) => void;
  onOrderRemoved: (orderId: string) => void;
}

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; icon: typeof Clock; bg: string }> = {
  pending: { label: 'Pendiente', color: 'text-amber-400', icon: Clock, bg: 'bg-amber-500/15 ring-amber-500/30' },
  paid: { label: 'Pagada', color: 'text-blue-400', icon: CheckCircle2, bg: 'bg-blue-500/15 ring-blue-500/30' },
  preparing: { label: 'En Preparación', color: 'text-orange-400', icon: ChefHat, bg: 'bg-orange-500/15 ring-orange-500/30' },
  ready: { label: 'Lista para Entregar', color: 'text-green-400', icon: Package, bg: 'bg-green-500/15 ring-green-500/30' },
  dispatched: { label: 'Despachada', color: 'text-gray-400', icon: Send, bg: 'bg-gray-500/15 ring-gray-500/30' },
};

const STATUS_FLOW: OrderStatus[] = ['pending', 'paid', 'preparing', 'ready'];

function getStatus(status: string | undefined): { key: OrderStatus; label: string; color: string; icon: typeof Clock; bg: string } {
  if (status && STATUS_CONFIG[status as OrderStatus]) {
    const s = status as OrderStatus;
    return { key: s, ...STATUS_CONFIG[s] };
  }
  return { key: 'pending', ...STATUS_CONFIG.pending };
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export function OrdersLiveSection({ orders, newIds, onOrderUpdated, onOrderRemoved }: OrdersLiveSectionProps) {
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [printingOrderId, setPrintingOrderId] = useState<string | null>(null);
  const [printAttempts, setPrintAttempts] = useState<Set<string>>(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timeout = window.setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [confirmDeleteId]);

  useEffect(() => {
    if (!printingOrderId) return;

    const handleAfterPrint = () => setPrintingOrderId(null);
    window.addEventListener('afterprint', handleAfterPrint);
    const frame = window.requestAnimationFrame(() => window.print());

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [printingOrderId]);

  const handleStatusChange = useCallback(async (orderId: string, newStatus: OrderStatus) => {
    setProcessingId(orderId);
    const current = orders.find((o) => o.id === orderId);
    const result = await updateOrderStatus(orderId, newStatus, current?.status);
    if (result.success && result.order) {
      onOrderUpdated(result.order);
    } else {
      // Conflicto de estado: sincronizar con el valor real del servidor.
      if (result.order) {
        onOrderUpdated(result.order);
      }
      setErrorMsg(result.error ?? 'No se pudo actualizar la orden.');
      setTimeout(() => setErrorMsg(null), 5000);
    }
    setProcessingId(null);
  }, [orders, onOrderUpdated]);

  const handleDelete = useCallback(async (order: Order) => {
    if (confirmDeleteId !== order.id) {
      setConfirmDeleteId(order.id);
      return;
    }

    setProcessingId(order.id);
    const result = await deleteOrder(order.id);
    if (result.success) {
      if (printingOrderId === order.id) setPrintingOrderId(null);
      setConfirmDeleteId(null);
      onOrderRemoved(order.id);
    } else {
      if (result.order) onOrderUpdated(result.order);
      setConfirmDeleteId(null);
      setErrorMsg(result.error ?? 'No se pudo eliminar la orden.');
      setTimeout(() => setErrorMsg(null), 5000);
    }
    setProcessingId(null);
  }, [confirmDeleteId, onOrderRemoved, onOrderUpdated, printingOrderId]);

  const filtered = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'dispatched');
    if (filter === 'all') return active;
    return active.filter((o) => o.status === filter);
  }, [orders, filter]);

  const counts = useMemo(() => {
    const c: Record<OrderStatus, number> = { pending: 0, paid: 0, preparing: 0, ready: 0, dispatched: 0 };
    for (const o of orders) if (o.status !== 'dispatched') c[o.status]++;
    return c;
  }, [orders]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-sm font-bold tracking-[0.16em] text-brand-light/50 uppercase">
            Órdenes Activas
          </h2>
          <span className="rounded-full bg-brand-primary/20 px-2 py-0.5 text-[10px] font-bold text-brand-primary">
            {orders.length}
          </span>
        </div>
      </div>

      {/* Filtros de status */}
      {errorMsg && (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 ring-1 ring-red-500/20">
          {errorMsg}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
            filter === 'all'
              ? 'bg-brand-primary text-brand-darker'
              : 'bg-white/[0.06] text-brand-light/50 hover:bg-white/[0.1]'
          )}
        >
          Todas ({orders.length})
        </button>
        {STATUS_FLOW.map((s) => {
          const cfg = STATUS_CONFIG[s];
          return (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                filter === s
                  ? cfg.bg + ' ' + cfg.color + ' ring-1'
                  : 'bg-white/[0.06] text-brand-light/50 hover:bg-white/[0.1]'
              )}
            >
              {cfg.label} ({counts[s]})
            </button>
          );
        })}
      </div>

      {/* Lista de órdenes */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/10 py-14 text-center">
          <Package className="size-8 text-brand-light/15" aria-hidden />
          <p className="text-sm font-medium text-brand-light/40">
            {filter === 'all' ? 'No hay órdenes registradas.' : `No hay órdenes "${getStatus(filter).label}".`}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((order) => {
            const cfg = getStatus(order.status);
            const Icon = cfg.icon;
            const nextIdx = STATUS_FLOW.indexOf(order.status) + 1;
            const nextStatus = nextIdx < STATUS_FLOW.length ? STATUS_FLOW[nextIdx] : null;
            const isNew = newIds.has(order.id);

            return (
              <div
                key={order.id}
                className={cn(
                  'rounded-xl bg-brand-dark ring-1 ring-brand-primary/20 transition-all',
                  isNew && 'animate-pulse ring-brand-primary/50'
                )}
              >
                {/* Header de la orden */}
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', cfg.bg)}>
                    <Icon className={cn('size-4', cfg.color)} aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 gap-y-0.5">
                      {order.order_number != null && (
                        <span className="rounded-md bg-brand-primary/15 px-1.5 py-0.5 font-heading text-[11px] font-bold text-brand-primary ring-1 ring-brand-primary/25">
                          #{String(order.order_number).padStart(4, '0')}
                        </span>
                      )}
                      <span className="min-w-0 truncate text-sm font-bold text-brand-light">
                        {order.customer_name?.trim() || 'Sin nombre'}
                      </span>
                      <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', cfg.bg, cfg.color)}>
                        {cfg.label}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 gap-y-0.5 text-[11px] text-brand-light/40">
                      <span>{formatTime(order.created_at)}</span>
                      <span>·</span>
                      <span className={cn(
                        'flex items-center gap-1',
                        order.pickup_type === 'delivery' ? 'text-brand-primary/70' : ''
                      )}>
                        {order.pickup_type === 'delivery' ? <Bike className="size-3" /> : <Building2 className="size-3" />}
                        {order.pickup_type === 'delivery' ? 'Delivery' : 'Tienda'}
                      </span>
                      {order.pickup_type === 'delivery' && order.delivery_zone && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-0.5">
                            <MapPin className="size-2.5" />
                            {order.delivery_zone}
                          </span>
                        </>
                      )}
                      {order.pickup_type === 'delivery' && order.delivery_reference?.trim() && (
                        <>
                          <span>·</span>
                          <span className="truncate max-w-[140px]" title={order.delivery_reference}>
                            📍 {order.delivery_reference}
                          </span>
                        </>
                      )}
                      <span>·</span>
                      <span>{timeAgo(order.created_at)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-brand-primary">{formatPrice(order.total_usd)}</p>
                    {order.total_bs != null && (
                      <p className="text-[10px] text-brand-light/35">{formatBolivares(order.total_bs)}</p>
                    )}
                  </div>
                </div>

                {/* Detalle de items */}
                <div className="border-t border-white/[0.04] px-4 py-2.5">
                  <ul className="flex flex-wrap gap-x-3 gap-y-0.5">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="text-xs text-brand-light/55">
                        {item.quantity}x {item.name}
                        {item.sideDishes && item.sideDishes.length > 0 && (
                          <span className="text-brand-light/30">
                            {' '}+{item.sideDishes.map((s) => s.name).join(', ')}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  {order.items.some((it) => it.note?.trim()) && (
                    <p className="mt-1 text-[10px] italic text-brand-light/25">
                      Notas: {order.items.filter((it) => it.note?.trim()).map((it) => it.note!.trim()).join(' | ')}
                    </p>
                  )}
                </div>

                {/* Acciones */}
                <div className="flex items-center gap-2 border-t border-white/[0.04] px-4 py-2.5">
                  {nextStatus ? (
                    <button
                      type="button"
                      disabled={processingId === order.id}
                      onClick={() => handleStatusChange(order.id, nextStatus)}
                      className={cn(
                        'flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all',
                        'bg-brand-accent/15 text-brand-primary ring-1 ring-brand-accent/30 hover:bg-brand-accent/25',
                        'disabled:opacity-50'
                      )}
                    >
                      {processingId === order.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <>
                          {nextStatus === 'paid' && <CheckCircle2 className="size-3.5" />}
                          {nextStatus === 'preparing' && <ChefHat className="size-3.5" />}
                          {nextStatus === 'ready' && <Package className="size-3.5" />}
                          Marcar como {STATUS_CONFIG[nextStatus].label}
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={processingId === order.id}
                      onClick={() => handleStatusChange(order.id, 'dispatched')}
                      className={cn(
                        'flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all',
                        'bg-gray-500/15 text-gray-400 ring-1 ring-gray-500/30 hover:bg-gray-500/25',
                        'disabled:opacity-50'
                      )}
                    >
                      {processingId === order.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <>
                          <Send className="size-3.5" />
                          Despachar
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      setPrintAttempts((current) => new Set(current).add(order.id));
                      setPrintingOrderId(order.id);
                    }}
                    aria-label={`${printAttempts.has(order.id) ? 'Volver a imprimir' : 'Imprimir comanda'}${order.order_number != null ? ` ${String(order.order_number).padStart(4, '0')}` : ''}`}
                    title={printAttempts.has(order.id) ? 'Volver a abrir el diálogo de impresión' : 'Abrir el diálogo de impresión'}
                    className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold text-brand-light/65 ring-1 ring-white/10 transition-colors hover:bg-white/[0.06] hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                  >
                    <Printer className="size-4" aria-hidden />
                    <span className="hidden sm:inline">{printAttempts.has(order.id) ? 'Reintentar' : 'Imprimir'}</span>
                  </button>
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      disabled={processingId === order.id}
                      onClick={() => handleDelete(order)}
                      aria-label={
                        confirmDeleteId === order.id
                          ? `Confirmar eliminación${order.order_number != null ? ` de la orden ${String(order.order_number).padStart(4, '0')}` : ''}`
                          : `Eliminar orden pendiente${order.order_number != null ? ` ${String(order.order_number).padStart(4, '0')}` : ''}`
                      }
                      title={confirmDeleteId === order.id ? 'Quitar esta orden de ventas e historial' : 'Eliminar porque no se confirmó por WhatsApp'}
                      className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold text-red-300 ring-1 ring-red-500/30 transition-colors hover:bg-red-500/15 hover:text-red-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:opacity-50"
                    >
                      {processingId === order.id ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                      ) : (
                        <Trash2 className="size-4" aria-hidden />
                      )}
                      <span className={confirmDeleteId === order.id ? undefined : 'hidden sm:inline'}>
                        {confirmDeleteId === order.id ? 'Confirmar' : 'Eliminar'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {printingOrderId && (() => {
        const order = orders.find((candidate) => candidate.id === printingOrderId);
        if (!order) return null;

        return (
          <article className="order-ticket-print" aria-label="Comanda para imprimir">
            <header className="order-ticket-header">
              <RestaurantLogo className="mx-auto mb-1 h-12 w-14" alt="" />
              <h1>{siteConfig.name}</h1>
              <p>COMANDA</p>
              {order.order_number != null && (
                <strong>#{String(order.order_number).padStart(4, '0')}</strong>
              )}
            </header>

            <div className="order-ticket-rule" />
            <dl className="order-ticket-meta">
              <div>
                <dt>Fecha</dt>
                <dd>{new Intl.DateTimeFormat('es-VE', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(order.created_at))}</dd>
              </div>
              <div>
                <dt>Cliente</dt>
                <dd>{order.customer_name?.trim() || 'Sin nombre'}</dd>
              </div>
              <div>
                <dt>Entrega</dt>
                <dd>{order.pickup_type === 'delivery' ? 'Delivery' : 'Retiro en tienda'}</dd>
              </div>
              {order.pickup_type === 'delivery' && order.delivery_zone && (
                <div>
                  <dt>Zona</dt>
                  <dd>{order.delivery_zone}</dd>
                </div>
              )}
              {order.pickup_type === 'delivery' && order.delivery_reference?.trim() && (
                <div>
                  <dt>Referencia</dt>
                  <dd>{order.delivery_reference.trim()}</dd>
                </div>
              )}
            </dl>

            <div className="order-ticket-rule" />
            <ul className="order-ticket-items">
              {order.items.map((item, index) => {
                const sidesTotal = item.sideDishes?.reduce((sum, side) => sum + side.price, 0) ?? 0;
                const itemTotal = (item.price + sidesTotal) * item.quantity;

                return (
                  <li key={`${item.id ?? item.name}-${index}`}>
                    <div className="order-ticket-row">
                      <strong>{item.quantity} × {item.name}</strong>
                      <strong>{formatPrice(itemTotal)}</strong>
                    </div>
                    {item.sideDishes?.map((side) => (
                      <p key={side.id} className="order-ticket-detail">+ {side.name}</p>
                    ))}
                    {item.note?.trim() && (
                      <p className="order-ticket-note">Nota: {item.note.trim()}</p>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="order-ticket-rule" />
            {order.delivery_cost != null && order.delivery_cost > 0 && (
              <div className="order-ticket-row">
                <span>Delivery</span>
                <span>{formatPrice(order.delivery_cost)}</span>
              </div>
            )}
            <div className="order-ticket-row">
              <strong>TOTAL</strong>
              <div className="order-ticket-amount">
                <strong className="order-ticket-total">{formatPrice(order.total_usd)}</strong>
                {order.total_bs != null && (
                  <span className="order-ticket-conversion">{formatBolivares(order.total_bs)}</span>
                )}
              </div>
            </div>
            <footer className="order-ticket-footer">Comanda registrada en el sistema</footer>
          </article>
        );
      })()}
    </div>
  );
}
