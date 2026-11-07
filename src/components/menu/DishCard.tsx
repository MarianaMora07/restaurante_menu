'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Plus, UtensilsCrossed } from 'lucide-react';
import type { Dish, UsdRateInfo } from '@/types/database';
import { cn } from '@/lib/utils';
import { DualPrice } from '@/components/ui/DualPrice';

interface DishCardProps {
  dish: Dish;
  rate: UsdRateInfo | null;
  onOpen: (dish: Dish) => void;
  onRequestAdd: (dish: Dish) => void;
  viewOnly?: boolean;
}

export function DishCard({ dish, rate, onOpen, onRequestAdd, viewOnly }: DishCardProps) {
  const soldOut = !dish.is_available;
  const [pop, setPop] = useState(0);

  function requestAdd() {
    setPop((n) => n + 1);
    onRequestAdd(dish);
  }

  return (
    <article className="group flex h-full w-[min(78vw,17rem)] shrink-0 snap-start flex-col rounded-[1.35rem] bg-brand-dark p-3 shadow-elevated ring-1 ring-white/[0.06] transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover hover:ring-brand-primary/35 sm:w-full sm:max-w-none">
      <button
        type="button"
        onClick={viewOnly ? undefined : () => onOpen(dish)}
        aria-label={`Ver detalles de ${dish.name}`}
        className={cn(
          'flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary active:scale-[0.98]',
          viewOnly ? 'cursor-default' : 'cursor-pointer'
        )}
      >
        <div className="relative aspect-[5/4] w-full overflow-hidden rounded-2xl bg-white/[0.04]">
          {dish.image_url ? (
            <Image
              src={dish.image_url}
              alt={dish.name}
              fill
              sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 78vw"
              className={cn('object-cover', soldOut && 'opacity-60 grayscale')}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-brand-light/15">
              <UtensilsCrossed className="size-10" aria-hidden />
            </div>
          )}
          {(dish.is_daily_menu || soldOut) && (
            <div className="absolute top-2.5 left-2.5">
              {soldOut ? (
                <span className="rounded-full bg-brand-darker/80 px-2.5 py-1 font-heading text-[10px] font-bold tracking-wide text-brand-light/85 uppercase ring-1 ring-white/15 backdrop-blur-sm">
                  Agotado
                </span>
              ) : (
                <span className="rounded-full bg-gradient-to-r from-brand-accent to-brand-primary px-2.5 py-1 font-heading text-[10px] font-bold tracking-wide text-brand-darker uppercase shadow-glow-accent">
                  Menú del Día
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 px-1 pt-3">
          <h3 className="line-clamp-2 font-heading text-[15px] leading-snug font-semibold text-brand-light">
            {dish.name}
          </h3>
          {dish.description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-brand-light/50">{dish.description}</p>
          )}
        </div>
      </button>
      <div className="mt-3 flex items-end justify-between gap-2 px-1 pb-0.5">
        <DualPrice
          amount={dish.price}
          rate={rate}
          align="start"
          className="font-heading text-base font-bold text-brand-primary"
        />
        {!viewOnly && (
          <button
            type="button"
            onClick={requestAdd}
            disabled={soldOut}
            aria-label={`Agregar ${dish.name} al pedido`}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent to-brand-primary text-brand-darker shadow-glow-accent transition-transform hover:brightness-110 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 disabled:saturate-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <span key={pop} className={cn('flex', pop > 0 && 'animate-add-pop')}>
              <Plus className="size-4" strokeWidth={2.75} aria-hidden />
            </span>
          </button>
        )}
      </div>
    </article>
  );
}
