'use client';

import { useEffect } from 'react';
import { BellRing, X } from 'lucide-react';
import type { AdminSection, Order } from '@/types/database';
import { formatPrice } from '@/lib/utils';

const TOAST_MS = 15000;

interface NewOrderNotificationsProps {
  order: Order | null;
  onDismiss: () => void;
  onNavigate: (section: AdminSection) => void;
}

/**
 * Toast de orden nueva. Presentacional: el canal en vivo, el sonido y el
 * auto-cierre los AdminLayout (fuente única de órdenes).
 */
export function NewOrderNotifications({ order, onDismiss, onNavigate }: NewOrderNotificationsProps) {
  // Auto-cierre a los 15 s; una orden nueva reinicia el temporizador.
  useEffect(() => {
    if (!order) return;
    const timer = setTimeout(onDismiss, TOAST_MS);
    return () => clearTimeout(timer);
  }, [order, onDismiss]);

  if (!order) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 top-4 z-50 w-[min(20rem,calc(100vw-2rem))] animate-slide-up rounded-xl bg-brand-dark p-4 shadow-lg ring-1 ring-brand-primary/40"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-primary/15 ring-1 ring-brand-primary/30">
          <BellRing className="size-4 text-brand-primary" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
              Nueva orden
            </p>
            {order.order_number != null && (
              <span className="rounded-md bg-brand-primary/15 px-1.5 py-0.5 font-heading text-[11px] font-bold text-brand-primary ring-1 ring-brand-primary/25">
                #{String(order.order_number).padStart(4, '0')}
              </span>
            )}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Descartar notificación"
              className="ml-auto rounded-full p-1 text-brand-light/40 transition-colors hover:bg-white/[0.07] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-brand-light">
            {order.customer_name?.trim() || 'Sin nombre'} · {formatPrice(order.total_usd)}
          </p>
          <p className="text-[11px] text-brand-light/45">
            {order.pickup_type === 'delivery'
              ? `Delivery${order.delivery_zone ? ` · ${order.delivery_zone}` : ''}`
              : 'Retiro en tienda'}
          </p>
          <button
            type="button"
            onClick={() => {
              onDismiss();
              onNavigate('orders');
            }}
            className="mt-3 w-full rounded-lg bg-brand-accent/15 py-1.5 text-xs font-bold text-brand-primary ring-1 ring-brand-accent/30 transition-colors hover:bg-brand-accent/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            Ver en Órdenes
          </button>
        </div>
      </div>
    </div>
  );
}
