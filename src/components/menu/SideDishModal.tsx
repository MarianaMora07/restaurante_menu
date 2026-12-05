'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChefHat, Plus, Sparkles, X } from 'lucide-react';
import type { Dish } from '@/types/database';
import { cn, formatPrice } from '@/lib/utils';
import { ModalShell } from '@/components/ui/ModalShell';

interface SideDishModalProps {
  dish: Dish;
  availableSides: Dish[];
  onConfirm: (selected: { id: string; name: string; price: number }[]) => void;
  onSkip: () => void;
}

interface SideGroup {
  group: string;
  items: Dish[];
}

export function SideDishModal({ dish, availableSides, onConfirm, onSkip }: SideDishModalProps) {
  const maxSides = dish.max_sides ?? 3;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const prefersReducedMotion = useReducedMotion();

  const groups = useMemo<SideGroup[]>(() => {
    const grouped = new Map<string, Dish[]>();
    for (const side of availableSides) {
      const key = side.side_dish_group || 'Otros';
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(side);
    }
    return Array.from(grouped.entries()).map(([group, items]) => ({ group, items }));
  }, [availableSides]);

  const selectedSides = useMemo(
    () => availableSides.filter((side) => selected.has(side.id)),
    [availableSides, selected]
  );
  const selectedTotal = selectedSides.reduce((sum, side) => sum + side.price, 0);

  function toggle(sideId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(sideId)) {
        next.delete(sideId);
      } else if (next.size < maxSides) {
        next.add(sideId);
      }
      return next;
    });
  }

  function handleConfirm() {
    const result = selectedSides.map((side) => ({
      id: side.id,
      name: side.name,
      price: side.price,
    }));
    onConfirm(result);
  }

  return (
    <ModalShell onClose={onSkip} label="Elegir acompañamientos" panelClassName="sm:max-w-2xl">
      <header className="relative shrink-0 overflow-hidden border-b border-white/10 bg-[linear-gradient(120deg,rgba(242,135,41,0.12),transparent_58%)] px-5 pt-5 pb-4 sm:px-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-heading text-[10px] font-bold tracking-[0.18em] text-brand-primary uppercase">
              <Sparkles className="size-3.5" aria-hidden />
              Arma tu plato
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold leading-tight text-brand-light sm:text-3xl">
              Elige tus contornos
            </h2>
            <p className="mt-1 max-w-md truncate text-xs text-brand-light/55 sm:text-sm">
              Para acompañar <span className="font-semibold text-brand-light/80">{dish.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Cerrar selección de acompañamientos"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-brand-light/45 ring-1 ring-white/10 transition-colors hover:bg-white/[0.07] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex flex-1 gap-1.5" aria-hidden>
            {Array.from({ length: maxSides }, (_, slot) => (
              <motion.span
                key={slot}
                animate={{
                  backgroundColor: slot < selected.size ? '#f2ae2e' : 'rgba(255,255,255,0.12)',
                  scaleY: slot < selected.size ? 1 : 0.72,
                }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                className="h-1.5 flex-1 rounded-full"
              />
            ))}
          </div>
          <span
            aria-live="polite"
            className="shrink-0 font-heading text-[11px] font-semibold tabular-nums text-brand-light/65"
          >
            {selected.size} de {maxSides}
          </span>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7 sm:py-5">
        {groups.length > 0 ? (
          <div className="flex flex-col gap-5 sm:gap-6">
            {groups.map(({ group, items }) => (
              <section key={group} aria-label={group}>
                <div className="mb-2.5 flex items-center gap-2.5">
                  <h3 className="font-heading text-xs font-bold text-brand-light/75">{group}</h3>
                  <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-brand-primary/30 to-transparent" />
                  <span className="text-[10px] font-medium text-brand-light/35">{items.length}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                  {items.map((side, itemIndex) => {
                    const isActive = selected.has(side.id);
                    const isFull = !isActive && selected.size >= maxSides;
                    const selectedOrder = selectedSides.findIndex((selectedSide) => selectedSide.id === side.id) + 1;

                    return (
                      <motion.button
                        key={side.id}
                        type="button"
                        onClick={() => toggle(side.id)}
                        disabled={isFull}
                        aria-pressed={isActive}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: isFull ? 0.48 : 1, y: 0 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.2, delay: prefersReducedMotion ? 0 : Math.min(itemIndex * 0.035, 0.2) }}
                        className={cn(
                          'group relative min-w-0 overflow-hidden rounded-lg text-left ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-not-allowed',
                          isActive
                            ? 'bg-brand-primary/[0.09] ring-2 ring-brand-primary shadow-[0_8px_24px_-12px_rgba(242,174,46,0.65)]'
                            : 'bg-white/[0.035] ring-white/[0.08] hover:bg-white/[0.07] hover:ring-white/20'
                        )}
                      >
                        <span className="relative block aspect-[5/3] overflow-hidden bg-brand-dark">
                          {side.image_url ? (
                            <Image
                              src={side.image_url}
                              alt={side.name}
                              fill
                              sizes="(min-width: 640px) 190px, 43vw"
                              className={cn(
                                'object-cover transition-transform duration-500 group-hover:scale-105',
                                isActive && 'scale-[1.03]'
                              )}
                            />
                          ) : (
                            <span className="flex h-full items-center justify-center bg-[linear-gradient(140deg,rgba(242,135,41,0.12),rgba(64,1,1,0.2))] text-brand-primary/50">
                              <ChefHat className="size-8" aria-hidden />
                            </span>
                          )}
                          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/10" />
                          <span
                            className={cn(
                              'absolute top-2 right-2 flex size-7 items-center justify-center rounded-full ring-1 transition-all',
                              isActive
                                ? 'bg-brand-primary text-brand-darker ring-brand-primary'
                                : 'bg-brand-darker/60 text-transparent ring-white/60 backdrop-blur-sm'
                            )}
                          >
                            <AnimatePresence mode="popLayout" initial={false}>
                              {isActive && (
                                <motion.span
                                  key="selected"
                                  initial={prefersReducedMotion ? false : { scale: 0.4, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={prefersReducedMotion ? undefined : { scale: 0.4, opacity: 0 }}
                                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                                  className="flex"
                                >
                                  <Check className="size-4" strokeWidth={3} aria-hidden />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </span>
                          {isActive && (
                            <motion.span
                              initial={prefersReducedMotion ? false : { opacity: 0, y: 5, scale: 0.9 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ type: 'spring', stiffness: 440, damping: 26 }}
                              className="absolute bottom-2 left-2 rounded-full bg-brand-primary px-2 py-1 font-heading text-[9px] font-bold text-brand-darker shadow-elevated"
                            >
                              Elegido {selectedOrder}
                            </motion.span>
                          )}
                          {!side.image_url && (
                            <span className="absolute right-2 bottom-2 font-heading text-[9px] font-bold text-brand-light/75">
                              CONTORNO
                            </span>
                          )}
                        </span>
                        <span className="flex min-h-[4.25rem] flex-col justify-between gap-1.5 p-2.5 sm:p-3">
                          <span className="line-clamp-2 font-heading text-xs font-bold leading-snug text-brand-light sm:text-sm">
                            {side.name}
                          </span>
                          <span className={cn('font-heading text-[10px] font-semibold', isActive ? 'text-brand-primary' : 'text-brand-light/55')}>
                            + {formatPrice(side.price)}
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary ring-1 ring-brand-primary/20">
              <ChefHat className="size-5" aria-hidden />
            </span>
            <p className="font-heading text-sm font-semibold text-brand-light/75">Hoy sin contornos</p>
            <p className="text-xs text-brand-light/40">Puedes agregar el plato tal como viene.</p>
          </div>
        )}
      </div>

      <footer className="shrink-0 border-t border-white/10 bg-brand-darker/95 px-5 pt-3 pb-4 backdrop-blur-md sm:px-7">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-heading text-[10px] font-bold tracking-[0.12em] text-brand-light/40 uppercase">
              Tu plato
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-brand-light/70">
              {selectedSides.length > 0
                ? selectedSides.map((side) => side.name).join(' · ')
                : `${dish.name} sin contornos`}
            </p>
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={selectedTotal}
              initial={prefersReducedMotion ? false : { y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { y: -8, opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              className="shrink-0 font-heading text-base font-bold text-brand-primary tabular-nums"
            >
              {formatPrice(dish.price + selectedTotal)}
            </motion.span>
          </AnimatePresence>
        </div>
        <div className="grid grid-cols-[0.9fr_1.1fr] gap-2.5">
          <button
            type="button"
            onClick={onSkip}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-white/[0.06] px-3 text-xs font-semibold text-brand-light/65 ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.1] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:text-sm"
          >
            <X className="size-3.5" aria-hidden />
            Sin contornos
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand-accent to-brand-primary px-3 font-heading text-xs font-bold text-brand-darker shadow-glow-accent transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light sm:text-sm"
          >
            <Plus className="size-4" strokeWidth={2.75} aria-hidden />
            Agregar plato
            {selected.size > 0 && <span className="tabular-nums">· {selected.size}</span>}
          </button>
        </div>
      </footer>
    </ModalShell>
  );
}
