'use client';

import { Clock, MapPin } from 'lucide-react';
import { siteConfig } from '@/config/site';
import type { RestaurantSchedule } from '@/types/database';
import { formatTime12, getScheduleSlots } from '@/lib/schedule';
import { useOpenLocation } from './LocationModal';

interface FooterProps {
  schedule: RestaurantSchedule | null;
}

/* Franja inferior de la portada: horario real, ubicación y copyright.
   Sin repetir el logo ni los botones que ya viven en el header y el hero. */
export function Footer({ schedule }: FooterProps) {
  const openLocation = useOpenLocation();
  const year = new Date().getFullYear();
  const slots = getScheduleSlots(schedule);
  const hours = slots.length
    ? slots
    : siteConfig.hours.map((slot) => ({
        days: slot.days,
        time: convertRangeTo12h(slot.time),
      }));
  return (
    <footer
      id="contacto"
      className="relative z-20 w-full border-t border-white/[0.08] bg-brand-darker/60 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3.5 text-xs text-brand-light/55 sm:flex-row sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
          <span className="inline-flex items-center gap-1.5 font-semibold text-brand-primary">
            <Clock className="size-3.5" aria-hidden />
            Horario:
          </span>
          {hours.map((slot, index) => (
            <span key={slot.days} className="inline-flex items-baseline gap-x-3">
              {index > 0 && <span className="hidden text-brand-light/25 sm:inline">|</span>}
              <span>
                {slot.days}{' '}
                <strong
                  className={
                    slot.time === 'Cerrado'
                      ? 'font-medium text-brand-light/35'
                      : 'font-medium text-brand-light'
                  }
                >
                  {slot.time}
                </strong>
              </span>
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={openLocation}
            className="inline-flex items-center gap-1 transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <MapPin className="size-3.5 text-brand-primary" aria-hidden />
            <span>Ver ubicación</span>
          </button>
          <span className="text-brand-light/25">•</span>
          <span>
            © {year} {siteConfig.name}
          </span>
        </div>
      </div>
    </footer>
  );
}

function convertRangeTo12h(range: string): string {
  const match = range.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
  if (!match) return range;
  return `${formatTime12(`${match[1].padStart(2, '0')}:${match[2]}`)} – ${formatTime12(`${match[3].padStart(2, '0')}:${match[4]}`)}`;
}
