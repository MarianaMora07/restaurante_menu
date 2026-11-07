'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Beef,
  CakeSlice,
  Coffee,
  Croissant,
  Fish,
  Flame,
  GlassWater,
  IceCreamCone,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  UtensilsCrossed,
  Wine,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '@/types/database';
import { cn } from '@/lib/utils';

const CATEGORY_ICONS: [string, LucideIcon][] = [
  ['bebida', GlassWater],
  ['postre', CakeSlice],
  ['helado', IceCreamCone],
  ['contorno', Salad],
  ['ensalada', Salad],
  ['entrada', Soup],
  ['sopa', Soup],
  ['carne', Beef],
  ['parrilla', Beef],
  ['pesc', Fish],
  ['marisco', Fish],
  ['hamburg', Sandwich],
  ['burger', Sandwich],
  ['sandwich', Sandwich],
  ['pizza', Pizza],
  ['desayuno', Croissant],
  ['cafe', Coffee],
  ['café', Coffee],
  ['vino', Wine],
  ['coctel', Wine],
  ['cóctel', Wine],
];

function iconFor(name: string): LucideIcon {
  const key = name.toLowerCase();
  return CATEGORY_ICONS.find(([match]) => key.includes(match))?.[1] ?? UtensilsCrossed;
}

interface CategoryTabsProps {
  categories: Category[];
  activeCategory: string;
  onSelect: (categoryId: string) => void;
}

export function CategoryTabs({ categories, activeCategory, onSelect }: CategoryTabsProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    trackRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeCategory]);

  return (
    <nav aria-label="Categorías del menú">
      <div
        ref={trackRef}
        role="tablist"
        className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 pt-1 pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-6"
      >
        <TabButton
          label="Menú del Día"
          active={activeCategory === 'daily'}
          featured
          icon={Flame}
          onClick={() => onSelect('daily')}
        />
        <TabButton
          label="Todo"
          active={activeCategory === 'all'}
          icon={UtensilsCrossed}
          onClick={() => onSelect('all')}
        />
        {categories.map((category) => (
          <TabButton
            key={category.id}
            label={category.name}
            active={activeCategory === category.slug}
            icon={iconFor(category.name)}
            onClick={() => onSelect(category.slug)}
          />
        ))}
      </div>
    </nav>
  );
}

interface TabButtonProps {
  label: string;
  active: boolean;
  featured?: boolean;
  icon: LucideIcon;
  onClick: () => void;
}

function TabButton({ label, active, featured = false, icon: Icon, onClick }: TabButtonProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden rounded-lg px-3 font-heading text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
        active ? 'text-brand-primary' : 'text-brand-light/55 hover:text-brand-light/85'
      )}
    >
      {active && (
        <motion.span
          layoutId="category-highlight"
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          className="absolute inset-0 rounded-lg bg-brand-primary/10 ring-1 ring-brand-primary/30"
        />
      )}
      <Icon
        className={cn(
          'relative z-10 size-4 shrink-0',
          featured && 'text-brand-accent',
          active && 'text-brand-primary'
        )}
        aria-hidden
      />
      <span className="relative z-10 whitespace-nowrap">
        {label}
      </span>
    </button>
  );
}
