'use client';

import { useCallback, useMemo, useState } from 'react';
import { Bike, Check, MapPin, Plus, Trash2 } from 'lucide-react';
import type { DeliveryZone, Order } from '@/types/database';
import { saveDeliveryZones } from '@/app/actions/settings';
import { cn, formatPrice } from '@/lib/utils';

interface DeliveryZonesCardProps {
  zones: DeliveryZone[];
  orders: Order[];
}

export function DeliveryZonesCard({ zones, orders }: DeliveryZonesCardProps) {
  const [list, setList] = useState<DeliveryZone[]>(zones);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const zoneStats = useMemo(() => {
    const stats = new Map<string, { count: number; totalUsd: number }>();
    for (const order of orders) {
      if (order.pickup_type !== 'delivery' || !order.delivery_zone) continue;
      const key = order.delivery_zone.trim().toLocaleLowerCase('es');
      const current = stats.get(key) ?? { count: 0, totalUsd: 0 };
      current.count += 1;
      current.totalUsd += order.total_usd;
      stats.set(key, current);
    }
    return stats;
  }, [orders]);

  const deliveryOrders = orders.filter((order) => order.pickup_type === 'delivery');
  const activeZones = list.filter((zone) => zone.is_active !== false).length;
  const deliverySales = deliveryOrders.reduce((sum, order) => sum + order.total_usd, 0);

  const addZone = () => {
    const id = `zone-${Date.now()}`;
    setList((prev) => [...prev, { id, name: '', cost: 0 }]);
  };

  const removeZone = (id: string) => {
    setList((prev) => prev.filter((z) => z.id !== id));
  };

  const updateZone = (id: string, field: 'name' | 'cost', value: string) => {
    setList((prev) =>
      prev.map((z) =>
        z.id === id
          ? { ...z, [field]: field === 'cost' ? Math.round(Number(value) * 100) / 100 : value }
          : z
      )
    );
  };

  const toggleZone = (id: string) => {
    setList((prev) =>
      prev.map((zone) =>
        zone.id === id ? { ...zone, is_active: zone.is_active === false } : zone
      )
    );
  };

  const handleSave = useCallback(async () => {
    const valid = list
      .filter((zone) => zone.name.trim() !== '')
      .map((zone) => ({
        ...zone,
        name: zone.name.trim(),
        is_active: zone.is_active !== false,
      }));
    if (valid.length === 0) {
      setError('Agrega al menos una zona.');
      return;
    }
    const names = valid.map((zone) => zone.name.toLocaleLowerCase('es'));
    if (new Set(names).size !== names.length) {
      setError('Cada zona debe tener un nombre único.');
      return;
    }
    setSaving(true);
    setError(null);
    const result = await saveDeliveryZones(valid);
    setSaving(false);
    if (!result.success) {
      setError(result.error ?? 'Error desconocido');
      return;
    }
    setList(valid);
  }, [list]);

  return (
    <div className="rounded-2xl bg-brand-dark/80 p-5 ring-1 ring-brand-primary/20">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="size-4 text-brand-primary" aria-hidden />
          <div>
            <h3 className="font-heading text-sm font-bold text-brand-light">Zonas de Delivery</h3>
            <p className="mt-0.5 text-[11px] text-brand-light/40">Activa las zonas disponibles para el checkout.</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs sm:text-right">
          <div>
            <p className="font-heading font-bold text-brand-light">{activeZones} activas</p>
            <p className="text-[10px] text-brand-light/40">de {list.length} zonas</p>
          </div>
          <span className="h-7 w-px bg-white/10" aria-hidden />
          <div>
            <p className="font-heading font-bold text-brand-primary">{deliveryOrders.length} pedidos</p>
            <p className="text-[10px] text-brand-light/40">{formatPrice(deliverySales)} acumulados</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {list.map((zone) => {
          const stats = zoneStats.get(zone.name.trim().toLocaleLowerCase('es'));
          const isActive = zone.is_active !== false;

          return (
            <div
              key={zone.id}
              className={cn(
                'rounded-xl border p-3 transition-colors',
                isActive ? 'border-white/[0.08] bg-white/[0.025]' : 'border-white/[0.05] bg-brand-darker/40'
              )}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_auto] items-center gap-2.5 sm:grid-cols-[minmax(0,1fr)_5.5rem_auto]">
                <input
                  type="text"
                  placeholder="Nombre de la zona"
                  value={zone.name}
                  onChange={(event) => updateZone(zone.id, 'name', event.target.value)}
                  aria-label="Nombre de la zona"
                  className="min-w-0 rounded-lg bg-brand-darker/80 px-3 py-2.5 text-sm text-brand-light ring-1 ring-white/10 placeholder:text-brand-light/30 focus:outline-none focus:ring-brand-primary/50"
                />
                <label className="relative">
                  <span className="sr-only">Costo de delivery</span>
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-brand-light/40">$</span>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    max="50"
                    value={zone.cost || ''}
                    onChange={(event) => updateZone(zone.id, 'cost', event.target.value)}
                    className="w-full rounded-lg bg-brand-darker/80 py-2.5 pr-2 pl-7 text-sm text-brand-light ring-1 ring-white/10 focus:outline-none focus:ring-brand-primary/50"
                  />
                </label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${zone.name || 'zona'}`}
                  onClick={() => toggleZone(zone.id)}
                  className={cn(
                    'flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
                    isActive
                      ? 'bg-brand-primary/12 text-brand-primary ring-1 ring-brand-primary/25'
                      : 'bg-white/[0.05] text-brand-light/40 ring-1 ring-white/10'
                  )}
                >
                  {isActive && <Check className="size-3" aria-hidden />}
                  <span className="hidden sm:inline">{isActive ? 'Activa' : 'Inactiva'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeZone(zone.id)}
                  aria-label={`Eliminar ${zone.name || 'zona'}`}
                  className="col-start-3 flex size-9 items-center justify-center rounded-lg text-brand-light/30 transition-colors hover:bg-white/[0.06] hover:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
                <p className="col-span-2 col-start-1 flex items-center gap-1.5 pl-1 text-[10px] text-brand-light/40">
                  <Bike className="size-3" aria-hidden />
                  {stats
                    ? `${stats.count} ${stats.count === 1 ? 'pedido' : 'pedidos'} · ${formatPrice(stats.totalUsd)} acumulados`
                    : 'Sin pedidos registrados'}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={addZone}
          className="flex items-center gap-1.5 rounded-lg bg-white/[0.06] px-3 py-2 text-xs font-semibold text-brand-light/60 transition-colors hover:bg-white/[0.1] hover:text-brand-light"
        >
          <Plus className="size-3.5" aria-hidden />
          Agregar zona
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className={cn(
            'rounded-lg px-4 py-2 text-xs font-bold transition-all',
            saving
              ? 'cursor-not-allowed bg-brand-primary/20 text-brand-light/30'
              : 'bg-brand-primary text-brand-darker hover:bg-brand-accent'
          )}
        >
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>

      {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
    </div>
  );
}
