'use client';

import { ArrowRight, MessageCircle } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { buildWhatsAppUrl, formatPrice } from '@/lib/utils';
import type { Dish } from '@/types/database';

interface HeroSectionProps {
  onOpenMenu: () => void;
  featuredDish: Dish | null;
  isOpen: boolean | null;
}

export function HeroSection({ onOpenMenu, featuredDish, isOpen }: HeroSectionProps) {
  return (
    <section
      aria-label="Inicio"
      className="relative z-20 flex flex-1 items-center px-5 pt-24 pb-10 sm:px-8 sm:pt-28 lg:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="max-w-2xl">
          <div className="mb-5 flex flex-wrap items-center gap-2.5 animate-fade-in-up [animation-delay:80ms]">
            {isOpen !== null && (
              <span className="flex items-center gap-2 rounded-full bg-brand-darker/50 px-3 py-1.5 text-xs font-semibold text-brand-light ring-1 ring-white/15 backdrop-blur-sm">
                <span
                  aria-hidden
                  className={`size-2 rounded-full ${isOpen ? 'bg-emerald-400' : 'bg-red-300'}`}
                />
                {isOpen ? 'Abierto ahora' : 'Cerrado ahora'}
              </span>
            )}
            {featuredDish?.is_daily_menu && (
              <span className="rounded-full bg-brand-primary/15 px-3 py-1.5 text-xs font-semibold text-brand-primary ring-1 ring-brand-primary/30 backdrop-blur-sm">
                Menú del día
              </span>
            )}
          </div>

          <h1 className="font-display text-4xl leading-[1.08] font-bold text-balance text-brand-light [filter:drop-shadow(0_2px_12px_rgba(0,0,0,0.75))] animate-fade-in-up [animation-delay:160ms] sm:text-6xl sm:leading-[1.05] lg:text-7xl">
            Menú del día
            <span className="mt-1 block text-brand-primary italic">y cocina casera</span>
          </h1>

          <p className="mt-5 max-w-lg text-sm leading-relaxed text-brand-light/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)] animate-fade-in-up [animation-delay:240ms] sm:text-base">
            Elige tus platos favoritos, consulta los precios y haz tu pedido por WhatsApp.
          </p>

          {featuredDish && (
            <div className="mt-6 border-l-2 border-brand-primary pl-3 animate-fade-in-up [animation-delay:320ms]">
              <p className="text-[10px] font-bold text-brand-primary uppercase">
                Plato destacado
              </p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-heading text-sm font-bold text-brand-light sm:text-base">
                <span>{featuredDish.name}</span>
                <span className="text-sm font-semibold text-brand-primary">
                  {formatPrice(featuredDish.price)}
                </span>
              </p>
            </div>
          )}

          <div className="mt-7 flex w-full flex-col gap-3 animate-fade-in-up [animation-delay:400ms] sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={onOpenMenu}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand-accent to-brand-primary px-6 font-heading text-sm font-bold text-brand-darker shadow-glow-accent transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light sm:w-auto sm:text-base"
          >
              Ver menú y precios
              <ArrowRight className="size-4" aria-hidden />
          </button>
            {siteConfig.whatsappNumber && (
              <a
                href={buildWhatsAppUrl(featuredDish?.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-darker/45 px-5 font-heading text-sm font-semibold text-brand-light ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:w-auto"
              >
                <MessageCircle className="size-4" aria-hidden />
                Pedir por WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
