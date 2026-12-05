'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Menu, X } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { buildWhatsAppUrl, cn } from '@/lib/utils';
import { RestaurantLogo } from '@/components/ui/RestaurantLogo';
import { useOpenLocation } from './LocationModal';

interface NavbarProps {
  onOpenMenu: () => void;
  isOpen: boolean | null;
}

const brandParts = siteConfig.name.trim().split(/\s+/);
const brandFirst = brandParts[0] ?? siteConfig.name;
const brandRest = brandParts.slice(1).join(' ');

export function Navbar({ onOpenMenu, isOpen }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const openLocationModal = useOpenLocation();

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const openMenu = () => {
    setMenuOpen(false);
    onOpenMenu();
  };

  const openLocation = () => {
    setMenuOpen(false);
    openLocationModal();
  };

  const whatsappUrl = siteConfig.whatsappNumber ? buildWhatsAppUrl() : null;

  const statusLabel = isOpen === null ? 'Horario' : isOpen ? 'Abierto ahora' : 'Cerrado ahora';

  return (
    <header className="relative z-30 w-full border-b border-white/[0.08]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:gap-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver al inicio"
          className="flex min-w-0 items-center gap-2.5 rounded-xl bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:gap-3"
        >
          <RestaurantLogo className="h-12 w-16 sm:h-14 sm:w-[4.75rem]" alt="" priority />
          <span className="flex min-w-0 flex-col items-start overflow-hidden text-left">
            <span className="w-full truncate font-display text-sm font-bold tracking-wider text-brand-light sm:text-lg">
              {brandFirst}
              {brandRest ? <span className="text-brand-primary"> {brandRest}</span> : null}
            </span>
            <span className="mt-1 hidden w-full truncate text-[11px] tracking-[0.16em] text-brand-light/55 uppercase sm:block">
              {siteConfig.tagline}
            </span>
          </span>
        </button>

        <nav className="hidden items-center gap-8 text-sm font-medium text-brand-light/75 lg:flex">
          <button
            type="button"
            onClick={openMenu}
            className="relative py-1 text-brand-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-primary"
          >
            Menú del día
          </button>
          <button
            type="button"
            onClick={openMenu}
            className="py-1 transition-colors hover:text-brand-light"
          >
            Especialidades
          </button>
          <button
            type="button"
            onClick={openLocation}
            className="py-1 transition-colors hover:text-brand-light"
          >
            Ubicación
          </button>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 transition-colors hover:text-brand-light"
            >
              Contacto
            </a>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="glass-pill flex items-center gap-2 overflow-hidden rounded-full px-2.5 py-1.5 text-xs font-medium text-brand-light sm:px-3">
            <span className="relative flex size-2">
              {isOpen && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={cn(
                  'relative inline-flex size-2 rounded-full',
                  isOpen === null && 'bg-brand-light/40',
                  isOpen === true && 'bg-emerald-500',
                  isOpen === false && 'bg-red-400'
                )}
              />
            </span>
            <span className="hidden min-[420px]:inline">{statusLabel}</span>
          </div>

          <Link
            href="/login"
            aria-label="Acceso administrativo"
            title="Acceso administrativo"
            className="glass-pill flex size-10 items-center justify-center rounded-xl text-brand-light/55 transition-all hover:border-brand-primary/40 hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <Lock className="size-4" aria-hidden />
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={menuOpen}
            className="glass-pill flex size-10 items-center justify-center rounded-xl text-brand-light transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary lg:hidden"
          >
            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      <div className={cn('border-b border-white/10 bg-brand-darker/95 px-6 py-5 backdrop-blur-xl lg:hidden', menuOpen ? 'block' : 'hidden')}>
        <button
          type="button"
          onClick={openMenu}
          className="block w-full border-b border-white/5 py-2.5 text-left text-base font-semibold text-brand-primary"
        >
          Menú del día
        </button>
        <button
          type="button"
          onClick={openMenu}
          className="block w-full border-b border-white/5 py-2.5 text-left text-base font-medium text-brand-light"
        >
          Especialidades
        </button>
        <button
          type="button"
          onClick={openLocation}
          className="block w-full border-b border-white/5 py-2.5 text-left text-base font-medium text-brand-light"
        >
          Ubicación
        </button>
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            className="block w-full py-2.5 text-left text-base font-medium text-brand-light"
          >
            Contacto
          </a>
        )}
      </div>
    </header>
  );
}
