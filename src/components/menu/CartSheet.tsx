'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Bike, Building2, Check, CheckCircle2, ClipboardCheck, MapPin, MessageCircle, Minus, Plus, ShoppingBag, Trash2, UserRound, X } from 'lucide-react';
import type { DeliveryZone, PickupType, UsdRateInfo } from '@/types/database';
import { buildOrderWhatsAppUrl, cn, formatPrice } from '@/lib/utils';
import { siteConfig } from '@/config/site';
import { ModalShell } from '@/components/ui/ModalShell';
import { DualPrice } from '@/components/ui/DualPrice';
import { useCart } from './CartContext';
import { saveOrder } from '@/app/actions/orders';

type CheckoutStep = 0 | 1 | 2;

const CHECKOUT_STEPS = [
  { label: 'Pedido', title: 'Revisa tu pedido' },
  { label: 'Retiro', title: '¿Cómo lo recibes?' },
  { label: 'Cliente', title: 'Datos para la comanda' },
] as const;

interface CartSheetProps {
  rate: UsdRateInfo | null;
  deliveryZones: DeliveryZone[];
  onClose: () => void;
}

export function CartSheet({ rate, deliveryZones, onClose }: CartSheetProps) {
  const {
    items,
    total,
    incrementItem,
    decrementItem,
    setItemNote,
    removeItem,
    clearCart,
  } = useCart();
  const [activeStep, setActiveStep] = useState<CheckoutStep>(0);
  const [stepDirection, setStepDirection] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [pickupType, setPickupType] = useState<PickupType>('tienda');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [deliveryReference, setDeliveryReference] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<number | null>(null);
  const whatsappReady = Boolean(siteConfig.whatsappNumber);
  // Token de idempotencia: uno por intento de checkout; los reintentos
  // reutilizan el mismo token y el servidor no duplica la orden.
  const clientTokenRef = useRef<string | null>(null);

  const selectedZone = deliveryZones.find((z) => z.id === selectedZoneId);
  const deliveryCost = pickupType === 'delivery' && selectedZone ? selectedZone.cost : 0;
  const totalWithDelivery = total + deliveryCost;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const canContinue =
    activeStep !== 1 ||
    pickupType !== 'delivery' ||
    deliveryZones.length === 0 ||
    Boolean(selectedZone);

  function goToStep(nextStep: CheckoutStep) {
    setStepDirection(nextStep > activeStep ? 1 : -1);
    setActiveStep(nextStep);
    setSaveError(null);
  }

  function continueCheckout() {
    if (activeStep === 0) goToStep(1);
    else if (activeStep === 1 && canContinue) goToStep(2);
  }

  async function handleConfirm() {
    if (isSending) return;
    if (pickupType === 'delivery' && deliveryZones.length > 0 && !selectedZone) {
      goToStep(1);
      setSaveError('Selecciona una zona de delivery para continuar.');
      return;
    }
    setIsSending(true);
    setSaveError(null);

    const refTrimmed = deliveryReference.trim();
    const waUrl = buildOrderWhatsAppUrl(
      items,
      customerName,
      rate,
      pickupType,
      selectedZone?.name,
      deliveryCost,
      refTrimmed || undefined
    );

    // iOS bloquea window.open tras un await: abrir la pestaña de forma síncrona
    // antes de guardar. Sin "noopener" en features para conservar la referencia
    // (con noopener window.open retorna null y no se podría asignar la URL).
    let win: Window | null = null;
    try {
      win = window.open('about:blank', '_blank');
      if (win) {
        try {
          win.opener = null;
        } catch {
          // Algunos navegadores impiden mutar opener; la navegación igual funciona.
        }
      }
    } catch {
      win = null;
    }

    let result;
    try {
      if (!clientTokenRef.current) {
        clientTokenRef.current = crypto.randomUUID();
      }
      result = await saveOrder({
        client_token: clientTokenRef.current,
        customer_name: customerName.trim() || null,
        items: items.map((item) => ({
          id: item.dishId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          note: item.note?.trim() || undefined,
          sideDishes: item.sideDishes ?? [],
        })),
        pickup_type: pickupType,
        delivery_zone: selectedZone?.name ?? null,
        delivery_reference: refTrimmed || null,
      });
    } catch {
      if (win && !win.closed) win.close();
      setSaveError('Error de conexión. Intenta de nuevo.');
      setIsSending(false);
      return;
    }

    if (!result.success) {
      if (win && !win.closed) win.close();
      setSaveError(result.error ?? 'No se pudo guardar la orden.');
      setIsSending(false);
      return;
    }

    clientTokenRef.current = null;
    setIsSending(false);
    setOrderNumber(result.order?.order_number ?? null);
    clearCart();
    setWhatsappUrl(waUrl);

    if (win && !win.closed) {
      win.location.href = waUrl;
    }
  }

  return (
    <ModalShell onClose={onClose} label="Tu pedido" panelClassName="max-h-[96dvh] sm:max-w-xl">
      <header className="shrink-0 border-b border-white/10 px-5 pt-4 pb-3.5 sm:px-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <ShoppingBag className="size-5 shrink-0 text-brand-primary" aria-hidden />
            <div className="min-w-0">
              <h2 className="font-heading text-base font-bold text-brand-light">Tu pedido</h2>
              {!whatsappUrl && items.length > 0 && (
                <p className="mt-0.5 text-[11px] text-brand-light/45">{CHECKOUT_STEPS[activeStep].title}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pedido"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-brand-light/45 transition-colors hover:bg-white/[0.07] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {!whatsappUrl && items.length > 0 && (
          <ol aria-label="Pasos del pedido" className="flex items-center">
            {CHECKOUT_STEPS.map((step, index) => {
              const isComplete = index < activeStep;
              const isCurrent = index === activeStep;
              const stepIndex = index as CheckoutStep;

              return (
                <li
                  key={step.label}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="flex min-w-0 flex-1 items-center last:flex-none"
                >
                  <button
                    type="button"
                    onClick={() => isComplete && goToStep(stepIndex)}
                    disabled={!isComplete}
                    className={cn(
                      'flex min-w-0 items-center gap-1.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
                      isComplete && 'cursor-pointer',
                      !isCurrent && !isComplete && 'cursor-default'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-1 transition-colors',
                        isCurrent
                          ? 'bg-brand-primary text-brand-darker ring-brand-primary'
                          : isComplete
                            ? 'bg-brand-primary/15 text-brand-primary ring-brand-primary/40'
                            : 'bg-white/[0.04] text-brand-light/35 ring-white/10'
                      )}
                    >
                      {isComplete ? <Check className="size-3.5" aria-hidden /> : index + 1}
                    </span>
                    <span
                      className={cn(
                        'truncate text-[10px] font-semibold sm:text-xs',
                        isCurrent ? 'text-brand-light' : isComplete ? 'text-brand-primary' : 'text-brand-light/35'
                      )}
                    >
                      {step.label}
                    </span>
                  </button>
                  {index < CHECKOUT_STEPS.length - 1 && (
                    <span
                      aria-hidden
                      className={cn(
                        'mx-2 h-px min-w-2 flex-1 transition-colors',
                        isComplete ? 'bg-brand-primary/60' : 'bg-white/10'
                      )}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </header>

      {whatsappUrl ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-brand-primary/15 ring-1 ring-brand-primary/30">
            <CheckCircle2 className="size-7 text-brand-primary" aria-hidden />
          </span>
          {orderNumber != null && (
            <p className="rounded-lg bg-brand-primary/10 px-4 py-2 font-heading text-sm font-bold text-brand-primary ring-1 ring-brand-primary/25">
              Comanda #{String(orderNumber).padStart(4, '0')}
            </p>
          )}
          <p className="text-sm font-medium text-brand-light/70">
            Orden guardada. Abre WhatsApp para confirmar el pedido.
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-accent to-brand-primary font-heading font-bold text-brand-darker shadow-elevated transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <MessageCircle className="size-5" aria-hidden />
            Abrir WhatsApp
          </a>
          <button
            type="button"
            onClick={() => {
              setWhatsappUrl(null);
              onClose();
            }}
            className="text-xs font-medium text-brand-light/40 transition-colors hover:text-brand-light"
          >
            Cerrar
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <ShoppingBag className="size-10 text-brand-light/15" aria-hidden />
          <p className="text-sm font-medium text-brand-light/50">
            Tu carrito está vacío. Agrega platos desde el menú.
          </p>
        </div>
      ) : (
        <>
          <AnimatePresence mode="wait" initial={false} custom={stepDirection}>
            <motion.div
              key={activeStep}
              initial={{ opacity: 0, x: stepDirection * 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection * -12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6"
            >
              {activeStep === 0 && (
                <ul aria-label="Platos del pedido" className="flex flex-col gap-2.5">
                  {items.map((item) => (
                    <motion.li
                      key={item.dishId}
                      layout
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 20, scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="flex flex-col gap-2.5 rounded-xl bg-white/[0.035] p-3.5 ring-1 ring-white/[0.09] transition-colors hover:bg-white/[0.055]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-heading text-sm font-bold leading-snug text-brand-light">{item.name}</p>
                          <p className="mt-1 text-[11px] font-medium text-brand-light/45">
                            {formatPrice(item.price)} por unidad
                          </p>
                        </div>
                        <DualPrice
                          amount={(item.price + (item.sideDishes?.reduce((sum, side) => sum + side.price, 0) ?? 0)) * item.quantity}
                          rate={rate}
                          className="shrink-0 pt-0.5 font-heading text-sm font-bold text-brand-primary"
                        />
                      </div>
                      {item.sideDishes && item.sideDishes.length > 0 && (
                        <ul className="flex flex-col gap-1 border-l-2 border-brand-primary/35 pl-3">
                          {item.sideDishes.map((side) => (
                            <li key={side.id} className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="min-w-0 truncate text-brand-light/60">+ {side.name}</span>
                              <span className="shrink-0 font-medium text-brand-primary/80">{formatPrice(side.price)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex shrink-0 items-center rounded-lg bg-brand-darker/70 ring-1 ring-white/10">
                          <button
                            type="button"
                            onClick={() => decrementItem(item.dishId)}
                            disabled={item.quantity <= 1}
                            aria-label={`Quitar una unidad de ${item.name}`}
                            className="flex size-9 items-center justify-center rounded-l-lg text-brand-light/70 transition-colors hover:bg-white/[0.08] hover:text-brand-light disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Minus className="size-3.5" aria-hidden />
                          </button>
                          <span className="w-8 text-center text-sm font-bold text-brand-light tabular-nums" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => incrementItem(item.dishId)}
                            aria-label={`Agregar una unidad de ${item.name}`}
                            className="flex size-9 items-center justify-center rounded-r-lg text-brand-light/70 transition-colors hover:bg-white/[0.08] hover:text-brand-light"
                          >
                            <Plus className="size-3.5" aria-hidden />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.dishId)}
                          aria-label={`Eliminar ${item.name} del pedido`}
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-brand-light/45 transition-colors hover:bg-red-500/15 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.note ?? ''}
                        onChange={(event) => setItemNote(item.dishId, event.target.value)}
                        placeholder="Nota para cocina (opcional)"
                        maxLength={140}
                        aria-label={`Nota para ${item.name}`}
                        className="h-9 w-full rounded-lg border border-white/10 bg-brand-darker/55 px-3 text-xs text-brand-light placeholder:text-brand-light/35 transition-colors focus:border-brand-accent focus:outline-none"
                      />
                    </motion.li>
                  ))}
                </ul>
              )}

              {activeStep === 1 && (
                <section aria-labelledby="pickup-step-title" className="flex flex-col gap-5">
                  <div>
                    <h3 id="pickup-step-title" className="font-heading text-base font-bold text-brand-light">
                      ¿Cómo quieres recibirlo?
                    </h3>
                    <p className="mt-1 text-xs text-brand-light/45">
                      Elige una modalidad para organizar la comanda.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      { type: 'tienda', label: 'En tienda', detail: 'Retiras tu pedido', Icon: Building2 },
                      { type: 'delivery', label: 'Delivery', detail: 'Lo llevamos a tu zona', Icon: Bike },
                    ] as const).map(({ type, label, detail, Icon }) => {
                      const isSelected = pickupType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setPickupType(type)}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex min-h-28 flex-col items-start justify-between gap-4 rounded-xl p-3.5 text-left ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:p-4',
                            isSelected
                              ? 'bg-brand-primary/[0.1] ring-brand-primary/70'
                              : 'bg-white/[0.035] ring-white/10 hover:bg-white/[0.07]'
                          )}
                        >
                          <span className="flex w-full items-center justify-between gap-2">
                            <span className={cn('flex size-9 items-center justify-center rounded-lg', isSelected ? 'bg-brand-primary/15 text-brand-primary' : 'bg-white/[0.06] text-brand-light/60')}>
                              <Icon className="size-4" aria-hidden />
                            </span>
                            {isSelected && <CheckCircle2 className="size-4 text-brand-primary" aria-hidden />}
                          </span>
                          <span>
                            <span className="block font-heading text-sm font-bold text-brand-light">{label}</span>
                            <span className="mt-0.5 block text-[11px] text-brand-light/45">{detail}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {pickupType === 'delivery' ? (
                    <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-3.5 sm:p-4">
                      {deliveryZones.length > 0 ? (
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="delivery-zone" className="flex items-center gap-1.5 text-xs font-semibold text-brand-light/70">
                            <MapPin className="size-3.5 text-brand-primary" aria-hidden />
                            Zona de entrega
                          </label>
                          <select
                            id="delivery-zone"
                            value={selectedZoneId}
                            onChange={(event) => setSelectedZoneId(event.target.value)}
                            className="h-11 w-full rounded-lg border border-white/15 bg-brand-darker px-3 text-sm text-brand-light focus:border-brand-primary focus:outline-none"
                          >
                            <option value="" className="bg-brand-dark text-brand-light">Seleccionar zona…</option>
                            {deliveryZones.map((zone) => (
                              <option key={zone.id} value={zone.id} className="bg-brand-dark text-brand-light">
                                {zone.name} — {formatPrice(zone.cost)}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <p className="text-xs leading-relaxed text-brand-light/50">
                          No hay zonas configuradas; podrás confirmar el área por WhatsApp.
                        </p>
                      )}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="delivery-reference" className="text-xs font-semibold text-brand-light/70">
                          Referencia de entrega <span className="font-normal text-brand-light/35">(opcional)</span>
                        </label>
                        <input
                          id="delivery-reference"
                          type="text"
                          value={deliveryReference}
                          onChange={(event) => setDeliveryReference(event.target.value)}
                          placeholder="Casa, edificio o punto de referencia"
                          maxLength={120}
                          className="h-11 w-full rounded-lg border border-white/15 bg-brand-darker px-3 text-sm text-brand-light placeholder:text-brand-light/35 focus:border-brand-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 rounded-xl border border-brand-primary/20 bg-brand-primary/[0.06] p-3.5 text-xs text-brand-light/65">
                      <Building2 className="size-4 shrink-0 text-brand-primary" aria-hidden />
                      <span>Tu pedido quedará marcado para retirar en el restaurante.</span>
                    </div>
                  )}
                </section>
              )}

              {activeStep === 2 && (
                <section aria-labelledby="customer-step-title" className="flex flex-col gap-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary ring-1 ring-brand-primary/20">
                      <UserRound className="size-4" aria-hidden />
                    </span>
                    <div>
                      <h3 id="customer-step-title" className="font-heading text-base font-bold text-brand-light">
                        Datos para la comanda
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-brand-light/45">
                        El nombre ayuda a identificar y entregar el pedido.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="customer-name" className="text-xs font-semibold text-brand-light/70">
                      Nombre del cliente <span className="font-normal text-brand-light/35">(obligatorio)</span>
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      value={customerName}
                      onChange={(event) => setCustomerName(event.target.value)}
                      placeholder="Nombre para identificar la orden"
                      maxLength={60}
                      autoComplete="name"
                      className="h-11 w-full rounded-lg border border-white/15 bg-white/[0.04] px-3 text-sm text-brand-light placeholder:text-brand-light/35 focus:border-brand-primary focus:outline-none"
                    />
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
                    <p className="mb-3 text-[10px] font-bold text-brand-light/45 uppercase">
                      Resumen de la comanda
                    </p>
                    <dl className="flex flex-col gap-2 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-brand-light/45">Modalidad</dt>
                        <dd className="text-right font-semibold text-brand-light">
                          {pickupType === 'tienda' ? 'Retiro en tienda' : 'Delivery'}
                        </dd>
                      </div>
                      {pickupType === 'delivery' && selectedZone && (
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-brand-light/45">Zona</dt>
                          <dd className="text-right font-semibold text-brand-light">{selectedZone.name}</dd>
                        </div>
                      )}
                      {pickupType === 'delivery' && deliveryReference.trim() && (
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-brand-light/45">Referencia</dt>
                          <dd className="max-w-[65%] text-right font-semibold text-brand-light">{deliveryReference.trim()}</dd>
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-brand-light/45">Productos</dt>
                        <dd className="text-right font-semibold text-brand-light">
                          {itemCount} {itemCount === 1 ? 'unidad' : 'unidades'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>

          <footer className="flex shrink-0 flex-col gap-3 border-t border-white/10 bg-white/[0.02] px-5 py-3.5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-brand-light/50">Total de la compra</span>
              <DualPrice
                amount={totalWithDelivery}
                rate={rate}
                className="font-heading text-lg font-bold text-brand-primary"
              />
            </div>
            {pickupType === 'delivery' && deliveryCost > 0 && (
              <p className="-mt-2 text-right text-[10px] text-brand-light/40">
                Incluye delivery {selectedZone?.name}: {formatPrice(deliveryCost)}
              </p>
            )}
            {saveError && (
              <p role="alert" className="rounded-lg bg-red-500/15 px-3 py-2 text-xs font-medium text-red-300 ring-1 ring-red-500/30">
                {saveError}
              </p>
            )}
            <div className="flex gap-2.5">
              {activeStep > 0 && (
                <button
                  type="button"
                  onClick={() => goToStep((activeStep - 1) as CheckoutStep)}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-brand-light/70 ring-1 ring-white/10 transition-colors hover:bg-white/[0.06] hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <ArrowLeft className="size-4" aria-hidden />
                  Atrás
                </button>
              )}
              {activeStep < 2 ? (
                <button
                  type="button"
                  onClick={continueCheckout}
                  disabled={!canContinue}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand-accent to-brand-primary px-4 font-heading text-sm font-bold text-brand-darker shadow-elevated transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Continuar
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={!whatsappReady || isSending}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand-accent to-brand-primary px-4 font-heading text-sm font-bold text-brand-darker shadow-elevated transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ClipboardCheck className="size-4" aria-hidden />
                  {isSending ? 'Guardando comanda…' : 'Registrar comanda'}
                </button>
              )}
            </div>
            {!whatsappReady && activeStep === 2 && (
              <p className="text-center text-[11px] text-brand-light/40">
                El número de WhatsApp del restaurante no está configurado.
              </p>
            )}
          </footer>
        </>
      )}
    </ModalShell>
  );
}
