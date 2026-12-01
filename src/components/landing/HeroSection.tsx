'use client';

import { ArrowRight } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { buildWhatsAppUrl, cn, formatPrice } from '@/lib/utils';
import type { Dish } from '@/types/database';

interface HeroSectionProps {
  onOpenMenu: () => void;
  featuredDish: Dish | null;
  isOpen: boolean | null;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
    </svg>
  );
}

export function HeroSection({ onOpenMenu, featuredDish, isOpen }: HeroSectionProps) {
  const statusText =
    isOpen === null
      ? 'Delivery disponible'
      : isOpen
        ? 'Abierto ahora • Delivery disponible'
        : 'Cerrado ahora';

  return (
    <section aria-label="Inicio" className="relative z-20 flex flex-1 items-center py-10 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-8">
          <div className={cn('space-y-6 animate-fade-in-up', featuredDish ? 'lg:col-span-7' : 'max-w-2xl lg:col-span-12')}>
            <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-brand-primary/95 sm:text-sm">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  isOpen === false ? 'bg-red-400' : 'bg-emerald-400'
                )}
              />
              <span>{statusText}</span>
            </div>

            <h1 className="font-display text-4xl leading-[1.08] font-bold tracking-tight text-brand-light [filter:drop-shadow(0_2px_12px_rgba(0,0,0,0.75))] sm:text-5xl md:text-6xl lg:text-[64px]">
              Menú del día
              <span className="mt-1 block font-semibold text-brand-primary italic">y cocina casera</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-brand-light/85 drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)] sm:text-lg">
              Elige tus platos favoritos preparados al momento, consulta los precios actualizados y haz tu pedido directo por WhatsApp.
            </p>

            <div className="flex flex-col items-stretch gap-3.5 pt-2 sm:flex-row sm:items-center sm:gap-4">
              <button
                type="button"
                onClick={onOpenMenu}
                className="group flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-brand-accent to-brand-primary px-7 py-4 text-sm font-bold text-brand-darker shadow-glow-accent transition-all hover:brightness-110 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light sm:text-base"
              >
                <span>Ver menú y precios</span>
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
              </button>

              {siteConfig.whatsappNumber && (
                <a
                  href={buildWhatsAppUrl(featuredDish?.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-pill group flex items-center justify-center gap-2.5 rounded-xl px-6 py-4 text-sm font-semibold text-brand-light transition-all hover:border-[#25D366]/60 hover:bg-emerald-950/60 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:text-base"
                >
                  <WhatsAppIcon className="size-5 text-[#25D366] transition-transform duration-200 group-hover:scale-110" />
                  <span>Pedir por WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {featuredDish && (
            <div className="w-full max-w-md animate-fade-in-up [animation-delay:150ms] lg:col-span-5 lg:justify-self-end">
              <article className="glass-card group relative overflow-hidden rounded-2xl p-6 sm:p-7">
                <div className="pointer-events-none absolute -top-12 -right-12 size-32 rounded-full bg-brand-primary/15 blur-2xl" />

                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] whitespace-nowrap text-brand-primary uppercase sm:text-[11px] sm:tracking-[0.18em]">
                    <span className="size-1.5 shrink-0 rounded-full bg-brand-primary" />
                    Recomendación del Chef
                  </span>
                  {featuredDish.is_daily_menu && (
                    <span className="shrink-0 rounded-full border border-brand-primary/20 bg-brand-primary/15 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-brand-primary">
                      Plato del día
                    </span>
                  )}
                </div>

                <h2 className="mb-2 font-display text-2xl font-bold text-brand-light sm:text-3xl">
                  {featuredDish.name}
                </h2>

                {featuredDish.description && (
                  <p className="mb-5 text-sm leading-relaxed text-brand-light/80">{featuredDish.description}</p>
                )}

                <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                  <div>
                    <span className="block text-[11px] tracking-wider text-brand-light/50 uppercase">Precio</span>
                    <span className="text-xl font-bold tracking-tight text-brand-primary sm:text-2xl">
                      {formatPrice(featuredDish.price)}
                    </span>
                  </div>

                  {siteConfig.whatsappNumber ? (
                    <a
                      href={buildWhatsAppUrl(featuredDish.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-brand-light transition-all hover:bg-brand-primary hover:text-brand-darker focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                    >
                      <span>Pedir este plato</span>
                      <ArrowRight className="size-4" aria-hidden />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenMenu}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-brand-light transition-all hover:bg-brand-primary hover:text-brand-darker focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                    >
                      <span>Ver en el menú</span>
                      <ArrowRight className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
              </article>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
