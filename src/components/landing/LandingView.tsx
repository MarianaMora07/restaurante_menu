'use client';

import Image from 'next/image';
import type { Dish, RestaurantSchedule } from '@/types/database';
import { Footer } from './Footer';
import { HeroSection } from './HeroSection';
import { Navbar } from './Navbar';

interface LandingViewProps {
  onOpenMenu: () => void;
  schedule: RestaurantSchedule | null;
  featuredDish: Dish | null;
  isOpen: boolean | null;
}

/* PRNG determinista (mulberry32) para partículas idénticas en SSR y
   cliente, evitando mismatch de hidratación. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Partículas de brasa cálida flotando sobre el video. */
const EMBER_PARTICLES = (() => {
  const rand = mulberry32(42);
  return Array.from({ length: 16 }, (_, i) => ({
    id: i,
    left: rand() * 100,
    size: 1.5 + rand() * 2.5,
    duration: 9 + rand() * 10,
    delay: rand() * 12,
    drift: (rand() - 0.5) * 60,
  }));
})();

function EmberParticles() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
      {EMBER_PARTICLES.map((p) => (
        <span
          key={p.id}
          className="ember-particle absolute bottom-0 rounded-full bg-brand-primary/70"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              '--drift': `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* La foto del plato destacado hace de fondo principal; el video queda como respaldo. */
export function LandingView({ onOpenMenu, schedule, featuredDish, isOpen }: LandingViewProps) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-darker">
      <div aria-hidden className="absolute inset-0 z-0 overflow-hidden">
        {featuredDish?.image_url ? (
          <Image
            src={featuredDish.image_url}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : (
          <video autoPlay loop muted playsInline className="h-full w-full object-cover">
            <source src="/videos/video_login.mp4" type="video/mp4" />
          </video>
        )}
        <div className="absolute inset-0 bg-brand-darker/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-darker/90 via-brand-darker/55 to-brand-darker/35 sm:bg-gradient-to-r sm:from-brand-darker/90 sm:via-brand-darker/60 sm:to-brand-darker/10" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-brand-darker/65 to-transparent" />
      </div>

      <EmberParticles />

      <Navbar onOpenMenu={onOpenMenu} />
      <HeroSection onOpenMenu={onOpenMenu} featuredDish={featuredDish} isOpen={isOpen} />
      <Footer schedule={schedule} />
    </div>
  );
}
