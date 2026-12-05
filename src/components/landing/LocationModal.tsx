'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Clock, MapPin, Navigation, X } from 'lucide-react';
import { ModalShell } from '@/components/ui/ModalShell';
import { siteConfig } from '@/config/site';
import { formatTime12, getScheduleSlots } from '@/lib/schedule';
import { buildWhatsAppUrl, cn } from '@/lib/utils';
import type { RestaurantSchedule } from '@/types/database';

interface LocationModalProps {
  schedule: RestaurantSchedule | null;
  isOpen: boolean | null;
  onClose: () => void;
}

const LocationContext = createContext<(() => void) | null>(null);

export function useOpenLocation(): () => void {
  const openLocation = useContext(LocationContext);
  return openLocation ?? (() => {});
}

export function LocationProvider({
  schedule,
  isOpen,
  children,
}: {
  schedule: RestaurantSchedule | null;
  isOpen: boolean | null;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const openLocation = useCallback(() => setOpen(true), []);

  return (
    <LocationContext.Provider value={openLocation}>
      {children}
      {open && <LocationModal schedule={schedule} isOpen={isOpen} onClose={() => setOpen(false)} />}
    </LocationContext.Provider>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
    </svg>
  );
}

function formatPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('58')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) {
    return `+58 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  const trimmed = raw.trim();
  return trimmed.startsWith('+') ? trimmed : `+${digits}`;
}

function convertRangeTo12h(range: string): string {
  const match = range.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
  if (!match) return range;
  return `${formatTime12(`${match[1].padStart(2, '0')}:${match[2]}`)} – ${formatTime12(`${match[3].padStart(2, '0')}:${match[4]}`)}`;
}

export function LocationModal({ schedule, isOpen, onClose }: LocationModalProps) {
  const [mounted, setMounted] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const address = siteConfig.address.trim();
  const mapsUrl = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : null;
  const embedUrl = address
    ? `https://maps.google.com/maps?q=${encodeURIComponent(address)}&hl=es&z=16&output=embed`
    : null;
  const slots = getScheduleSlots(schedule);
  const hours = slots.length
    ? slots
    : siteConfig.hours.map((slot) => ({
        days: slot.days,
        time: convertRangeTo12h(slot.time),
      }));
  const whatsappUrl = siteConfig.whatsappNumber ? buildWhatsAppUrl() : null;

  return createPortal(
    <ModalShell onClose={onClose} label="Ubicación del restaurante" panelClassName="sm:max-w-xl">
      <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-6">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-brand-primary uppercase">Cómo llegar</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-brand-light sm:text-3xl">Nuestra ubicación</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ubicación"
          className="rounded-full bg-white/5 p-2 text-brand-light/70 ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div className="px-5 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-brand-darker ring-1 ring-white/10">
          {embedUrl ? (
            <>
              {!mapReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-brand-darker">
                  <span className="size-8 animate-spin rounded-full border-2 border-brand-primary/30 border-t-brand-primary" />
                </div>
              )}
              <iframe
                title={`Mapa de ${siteConfig.name}`}
                src={embedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                onLoad={() => setMapReady(true)}
                className={cn('h-56 max-h-[40vh] w-full border-0 sm:h-72', mapReady ? 'opacity-100' : 'opacity-0')}
              />
            </>
          ) : (
            <div className="flex h-52 max-h-[40vh] flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_center,rgb(242_174_46/0.16),transparent_62%)] px-6 text-center sm:h-60">
              <span className="flex size-14 items-center justify-center rounded-full bg-brand-primary/15 ring-1 ring-brand-primary/30">
                <MapPin className="size-7 text-brand-primary" aria-hidden />
              </span>
              <p className="max-w-xs text-sm leading-relaxed text-brand-light/70">
                El mapa aparece aquí en cuanto se publique la dirección del salón.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4 sm:px-6">
        <div className="rounded-2xl bg-black/25 p-4 ring-1 ring-white/10">
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-brand-primary uppercase">
            <MapPin className="size-3.5" aria-hidden />
            Dirección
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-light">
            {address || 'Dirección por confirmar'}
          </p>
          {isOpen !== null && (
            <p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-brand-light/80">
              <span className={cn('size-2 rounded-full', isOpen ? 'bg-emerald-400' : 'bg-red-400')} />
              {isOpen ? 'Abierto ahora' : 'Cerrado ahora'}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-black/25 p-4 ring-1 ring-white/10">
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-brand-primary uppercase">
            <Clock className="size-3.5" aria-hidden />
            Horario
          </p>
          <ul className="mt-2 space-y-1.5">
            {hours.map((slot) => (
              <li key={slot.days} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-brand-light/65">{slot.days}</span>
                <span className={slot.time === 'Cerrado' ? 'font-medium text-brand-light/35' : 'font-semibold text-brand-light'}>
                  {slot.time}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 px-5 pb-5 sm:flex-row sm:px-6">
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-brand-light ring-1 ring-white/10 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <Navigation className="size-4 text-brand-primary" aria-hidden />
            Abrir en Maps
          </a>
        )}
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-brand-darker transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
          >
            <WhatsAppIcon className="size-4" />
            <span>Contacto · {formatPhone(siteConfig.whatsappNumber)}</span>
          </a>
        )}
      </div>
    </ModalShell>,
    document.body
  );
}
