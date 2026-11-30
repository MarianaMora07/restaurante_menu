import Image from 'next/image';

interface RestaurantLogoProps {
  className?: string;
  alt?: string;
  priority?: boolean;
}

export function RestaurantLogo({
  className = 'h-12 w-14',
  alt = 'Logotipo de JOSWIL Restaurante',
  priority = false,
}: RestaurantLogoProps) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
    >
      <Image
        src="/joswil-logo.png"
        alt={alt}
        fill
        priority={priority}
        sizes="160px"
        className="object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.65)]"
      />
    </span>
  );
}
