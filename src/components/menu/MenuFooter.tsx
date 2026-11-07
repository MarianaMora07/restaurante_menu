'use client';

import { BookOpen, Clock3, House, MapPin, MessageCircle, UtensilsCrossed } from 'lucide-react';
import { siteConfig } from '@/config/site';
import type { RestaurantSchedule } from '@/types/database';
import { getScheduleSlots } from '@/lib/schedule';
import { buildWhatsAppUrl } from '@/lib/utils';

interface MenuFooterProps {
  schedule: RestaurantSchedule | null;
  onBack?: () => void;
}

export function MenuFooter({ schedule, onBack }: MenuFooterProps) {
  const year = new Date().getFullYear();
  const slots = getScheduleSlots(schedule);
  const hours = slots.length > 0 ? slots : siteConfig.hours;
  const hoursText = hours.map((slot) => `${slot.days}: ${slot.time}`).join(' · ');
  const whatsappUrl = siteConfig.whatsappNumber ? buildWhatsAppUrl() : null;

  return (
    <footer className="relative mt-8 border-t border-brand-primary/30 bg-brand-dark text-brand-light shadow-[0_-12px_40px_-28px_rgba(242,174,46,0.5)]">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-primary/55 to-transparent"
      />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:py-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary/12 text-brand-primary ring-1 ring-brand-primary/30">
              <UtensilsCrossed className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold sm:text-base">
                {siteConfig.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-brand-light/45">{siteConfig.tagline}</p>
            </div>
          </div>

          <nav
            aria-label="Navegación del pie"
            className="inline-flex items-center gap-1 self-start rounded-xl border border-white/10 bg-brand-darker/35 p-1 text-xs font-semibold sm:self-auto"
          >
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-brand-light/60 transition-colors hover:bg-white/[0.06] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                <House className="size-3.5" aria-hidden />
                Inicio
              </button>
            )}
            <a
              href="#menu"
              aria-current="location"
              className="flex h-9 items-center gap-1.5 rounded-lg bg-brand-primary/12 px-3 text-brand-primary ring-1 ring-brand-primary/25 transition-colors hover:bg-brand-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <BookOpen className="size-3.5" aria-hidden />
              Carta
            </a>
          </nav>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 items-center justify-center gap-2 self-start rounded-lg bg-gradient-to-r from-brand-accent to-brand-primary px-4 text-xs font-bold text-brand-darker shadow-glow-accent transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light sm:self-auto"
            >
              <MessageCircle className="size-4" aria-hidden />
              WhatsApp
            </a>
          )}
        </div>

        <div id="horarios-menu" className="border-t border-white/10 py-3.5">
          <div className="mx-auto flex max-w-4xl items-start justify-center gap-2.5 text-center sm:items-center">
            <Clock3 className="mt-0.5 size-4 shrink-0 text-brand-primary sm:mt-0" aria-hidden />
            <p className="text-center text-xs leading-relaxed text-brand-light/65">
              <span className="font-bold text-brand-primary">Horario:</span>{' '}
              {hoursText}
            </p>
          </div>
          {siteConfig.address && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-brand-light/50">
              <MapPin className="size-3.5 shrink-0 text-brand-primary/80" aria-hidden />
              {siteConfig.address}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-brand-primary/15 bg-brand-darker text-brand-light/45">
        <div className="mx-auto flex max-w-6xl items-center justify-center px-5 py-3 text-[10px] sm:px-8">
          <p>© {year} {siteConfig.name}</p>
        </div>
      </div>
    </footer>
  );
}
