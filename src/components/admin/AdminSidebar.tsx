'use client';

import { useState } from 'react';
import { Banknote, Bell, CalendarClock, CalendarDays, ChevronDown, ClipboardList, FolderTree, LayoutDashboard, LogOut, MapPin, Megaphone, Salad, Settings2, UtensilsCrossed, X } from 'lucide-react';
import type { AdminSection } from '@/types/database';
import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';
import { RestaurantLogo } from '@/components/ui/RestaurantLogo';

interface AdminSidebarProps {
  activeSection: AdminSection;
  onNavigate: (section: AdminSection) => void;
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

type SidebarGroupId = 'menu' | 'orders' | 'admin';

interface SidebarNavItem {
  section: AdminSection;
  label: string;
  icon: typeof UtensilsCrossed;
}

const NAV_GROUPS: {
  id: SidebarGroupId;
  label: string;
  icon: typeof UtensilsCrossed;
  items: SidebarNavItem[];
}[] = [
  {
    id: 'menu',
    label: 'Gestión del menú',
    icon: UtensilsCrossed,
    items: [
      { section: 'menu', label: 'Platos', icon: UtensilsCrossed },
      { section: 'categories', label: 'Categorías', icon: FolderTree },
      { section: 'contornos', label: 'Contornos', icon: Salad },
      { section: 'promos', label: 'Promociones', icon: Megaphone },
      { section: 'daily-menu', label: 'Menú del Día', icon: CalendarDays },
    ],
  },
  {
    id: 'orders',
    label: 'Órdenes',
    icon: Bell,
    items: [{ section: 'orders', label: 'Órdenes en vivo', icon: Bell }],
  },
  {
    id: 'admin',
    label: 'Administración y reportes',
    icon: Settings2,
    items: [
      { section: 'history', label: 'Historial de órdenes', icon: ClipboardList },
      { section: 'rate', label: 'Tasa del Día', icon: Banknote },
      { section: 'delivery-zones', label: 'Zonas Delivery', icon: MapPin },
    ],
  },
];

const SECTION_GROUP: Record<AdminSection, SidebarGroupId | null> = {
  dashboard: null,
  menu: 'menu',
  categories: 'menu',
  contornos: 'menu',
  promos: 'menu',
  'daily-menu': 'menu',
  orders: 'orders',
  history: 'admin',
  rate: 'admin',
  'delivery-zones': 'admin',
  schedule: null,
};

const sectionTitles: Record<AdminSection, string> = {
  dashboard: 'Resumen general',
  menu: 'Gestión del Menú',
  contornos: 'Gestión de Contornos',
  rate: 'Tasa del Día',
  promos: 'Promociones',
  categories: 'Categorías',
  'daily-menu': 'Generar Menú del Día',
  history: 'Historial de Órdenes',
  orders: 'Órdenes en Vivo',
  'delivery-zones': 'Zonas de Delivery',
  schedule: 'Horario del Restaurante',
};

export function AdminSidebar({ activeSection, onNavigate, onLogout, isOpen, onClose }: AdminSidebarProps) {
  const [expandedGroups, setExpandedGroups] = useState<Set<SidebarGroupId>>(
    () => new Set(NAV_GROUPS.map(({ id }) => id))
  );

  function handleNav(section: AdminSection) {
    const group = SECTION_GROUP[section];
    if (group) {
      setExpandedGroups((current) => new Set(current).add(group));
    }
    onNavigate(section);
    onClose();
  }

  function renderNavItem({ section, label, icon: Icon }: SidebarNavItem) {
    const active = activeSection === section;

    return (
      <button
        key={section}
        type="button"
        onClick={() => handleNav(section)}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          active
            ? 'bg-brand-accent/15 text-brand-primary ring-1 ring-brand-accent/30'
            : 'text-brand-light/55 hover:bg-white/[0.05] hover:text-brand-light'
        )}
      >
        <Icon className={cn('size-4 shrink-0', active ? 'text-brand-primary' : 'text-brand-light/35')} aria-hidden />
        <span className="truncate">{label}</span>
      </button>
    );
  }

  return (
    <>
      {/* Overlay móvil */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm animate-fade-in lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-[60] flex w-64 flex-col bg-brand-dark ring-1 ring-brand-primary/15 transition-transform duration-300 ease-out',
          'lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 lg:rounded-none',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
          <RestaurantLogo className="h-12 w-14" alt="" />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-tight text-brand-light">
              {siteConfig.name}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold tracking-[0.16em] text-brand-primary/60 uppercase">
              Panel Admin
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="rounded-full p-1.5 text-brand-light/40 transition-colors hover:bg-white/[0.07] hover:text-brand-light lg:hidden"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Secciones del administrador">
          <div className="flex flex-col gap-1.5">
            <div className="px-3 pb-1 text-[10px] font-semibold text-brand-light/35 uppercase">General</div>
            <div className="px-2">
              {renderNavItem({ section: 'dashboard', label: 'Resumen general', icon: LayoutDashboard })}
            </div>
            <div className="my-1 border-t border-white/[0.06]" />
            {NAV_GROUPS.map(({ id, label, icon: Icon, items }) => {
              const isExpanded = expandedGroups.has(id);
              const groupIsActive = items.some((item) => item.section === activeSection);

              return (
                <section key={id} className="overflow-hidden rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedGroups((current) => {
                        const next = new Set(current);
                        if (next.has(id)) next.delete(id);
                        else next.add(id);
                        return next;
                      });
                    }}
                    aria-expanded={isExpanded}
                    aria-controls={`admin-nav-${id}`}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors',
                      groupIsActive
                        ? 'text-brand-light'
                        : 'text-brand-light/50 hover:bg-white/[0.04] hover:text-brand-light/80'
                    )}
                  >
                    <Icon className={cn('size-4 shrink-0', groupIsActive ? 'text-brand-primary' : 'text-brand-light/35')} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    <ChevronDown
                      className={cn('size-4 shrink-0 text-brand-light/35 transition-transform', isExpanded && 'rotate-180')}
                      aria-hidden
                    />
                  </button>
                  {isExpanded && (
                    <ul id={`admin-nav-${id}`} className="ml-4 flex flex-col gap-1 border-l border-white/10 py-1 pl-2">
                      {items.map((item) => <li key={item.section}>{renderNavItem(item)}</li>)}
                    </ul>
                  )}
                </section>
              );
            })}

            <div className="my-1 border-t border-white/[0.06]" />
            <div className="px-3 pb-1 text-[10px] font-semibold text-brand-light/35 uppercase">Operación</div>
            <div className="pl-2">
              {renderNavItem({ section: 'schedule', label: 'Horario del restaurante', icon: CalendarClock })}
            </div>
          </div>
        </nav>

        {/* Logout */}
        <div className="border-t border-white/5 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-brand-light/45 transition-colors hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut className="size-[18px] shrink-0" aria-hidden />
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}

export { sectionTitles };
