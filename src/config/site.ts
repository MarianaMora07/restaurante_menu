export const siteConfig = {
  name: process.env.NEXT_PUBLIC_RESTAURANT_NAME ?? 'JOSWIL RESTAURANTE',
  tagline: 'Sabor artesanal en cada plato',
  description:
    'Carta digital con nuestros platos, promociones exclusivas y el Menú del Día.',
  address:
    process.env.NEXT_PUBLIC_RESTAURANT_ADDRESS ??
    'Avenida Principal de Castillito, Cachamay, Municipio Caroní, Estado Bolívar',
  mapsUrl: 'https://maps.app.goo.gl/qq2NjUJsesyk4rTH7',
  mapEmbedUrl: 'https://maps.google.com/maps?q=8.313786,-62.706823&z=17&hl=es&output=embed',
  hours: [
    { days: 'Lunes a Viernes', time: '11:00 – 22:00' },
    { days: 'Sábado y Domingo', time: '12:00 – 23:00' },
  ],
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '',
} as const;
