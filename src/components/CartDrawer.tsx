import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  IstStatus,
  RestaurantSettings,
} from '../types/restaurant.ts';
import {
  format12Hour,
  formatWhatsappDisplay,
  normalizeIndianPhone,
  normalizeWhatsappNumber,
} from '../lib/validation.ts';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  settings: RestaurantSettings;
  istStatus: IstStatus;
  onUpdateQty: (menuItemId: number, delta: number) => void;
  onRemoveItem: (menuItemId: number) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  settings,
  istStatus,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [orderMode, setOrderMode] = useState<'whatsapp' | 'pickup'>('whatsapp');
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [pickupDate, setPickupDate] = useState(istStatus.currentDateIst);
  const [pickupTime, setPickupTime] = useState('19:30');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    referenceCode: string;
    subtotalInr: number;
    discountInr: number;
    totalInr: number;
    channel: 'whatsapp' | 'pickup';
    orderType: 'pickup' | 'delivery';
    whatsappUrl?: string;
  } | null>(null);
  const waDigits = useMemo(
    () => normalizeWhatsappNumber(settings.whatsappNumber),
    [settings.whatsappNumber]
  );
  const waEnabled = settings.whatsappNotificationsEnabled && waDigits.length >= 10;
  const waDisplay = useMemo(
    () => formatWhatsappDisplay(settings.whatsappNumber),
    [settings.whatsappNumber]
  );

  useEffect(() => {
    if (!waEnabled && orderMode === 'whatsapp') {
      setOrderMode('pickup');
    }
  }, [waEnabled, orderMode]);

  const subtotalInr = useMemo(
    () => cart.reduce((sum, item) => sum + item.menuItem.priceInr * item.quantity, 0),
    [cart]
  );
  const totalInr = subtotalInr;

  if (!isOpen) return null;

  const buildOrderWhatsappUrl = (params: {
    referenceCode: string;
    orderType: 'pickup' | 'delivery';
    cleanPhone: string;
    total: number;
    address?: string;
  }) => {
    const lines = cart.map(
      (c) =>
        `• ${c.menuItem.name} × ${c.quantity} = ₹${c.menuItem.priceInr * c.quantity}`
    );
    const preferredTimeText =
      pickupDate && pickupTime
        ? `${pickupDate} at ${format12Hour(pickupTime)} IST`
        : pickupTime
        ? `${format12Hour(pickupTime)} IST`
        : pickupDate || '';

    const msg = [
      `*New Order Request – ${settings.restaurantName}*`,
      `*Order ID:* ${params.referenceCode}`,
      `*Order Type:* ${params.orderType === 'delivery' ? 'DELIVERY' : 'PICKUP'}`,
      '',
      `*Customer Name:* ${customerName.trim()}`,
      `*Phone Number:* +91 ${params.cleanPhone}`,
      params.orderType === 'delivery' && params.address
        ? `*Delivery Address:* ${params.address}`
        : null,
      preferredTimeText
        ? params.orderType === 'pickup'
          ? `*Preferred Pickup Time:* ${preferredTimeText}`
          : `*Preferred Time:* ${preferredTimeText}`
        : null,
      '',
      '*Ordered Items:*',
      ...lines,
      '',
      `*Total Amount:* ₹${params.total}`,
      specialInstructions.trim()
        ? `*Instructions:* ${specialInstructions.trim()}`
        : null,
      '',
      '_Note: Awaiting restaurant acknowledgement on WhatsApp to confirm this order._',
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cart.length === 0) {
      setError('Please add at least one dish to your cart.');
      return;
    }

    if (customerName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }

    const cleanPhone = normalizeIndianPhone(customerPhone);
    if (!cleanPhone) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (orderMode === 'whatsapp') {
      if (!waEnabled) {
        setOrderMode('pickup');
        setError('WhatsApp ordering is currently disabled. Please place a Pickup Pre-Order.');
        return;
      }
      if (fulfillmentType === 'delivery' && deliveryAddress.trim().length < 5) {
        setError('Please enter your delivery address.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: customerName.trim(),
            customerPhone: cleanPhone,
            pickupDate,
            pickupTime,
            specialInstructions,
            channel: 'whatsapp',
            orderType: fulfillmentType,
            deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress.trim() : undefined,
            items: cart.map((c) => ({
              menuItemId: c.menuItem.id,
              quantity: c.quantity,
            })),
          }),
        });
        const data = (await res.json()) as {
          order?: {
            referenceCode: string;
            subtotalInr: number;
            discountInr: number;
            totalInr: number;
          };
          error?: string;
        };
        if (!res.ok || !data.order) {
          setError(data.error ?? 'Unable to save your WhatsApp order. Please try again.');
          return;
        }

        const savedOrder = data.order;
        const waUrl = buildOrderWhatsappUrl({
          referenceCode: savedOrder.referenceCode,
          orderType: fulfillmentType,
          cleanPhone,
          total: savedOrder.totalInr,
          address: fulfillmentType === 'delivery' ? deliveryAddress.trim() : undefined,
        });

        setConfirmedOrder({
          ...savedOrder,
          channel: 'whatsapp',
          orderType: fulfillmentType,
          whatsappUrl: waUrl,
        });
        onClearCart();
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      } catch {
        setError('Network error while saving your WhatsApp order.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Online Pickup Pre-Order
    const hasCustomSpecial = cart.some((c) => c.menuItem.id < 0);
    if (hasCustomSpecial) {
      setError(
        'Custom Today’s Special offers are ordered via WhatsApp. Please switch to "WhatsApp Order" above or remove the custom special.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: cleanPhone,
          pickupDate,
          pickupTime,
          specialInstructions,
          channel: 'pickup_preorder',
          orderType: 'pickup',
          items: cart.map((c) => ({
            menuItemId: c.menuItem.id,
            quantity: c.quantity,
          })),
        }),
      });
      const data = (await res.json()) as {
        order?: {
          referenceCode: string;
          subtotalInr: number;
          discountInr: number;
          totalInr: number;
        };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Unable to submit pickup pre-order.');
      } else {
        const savedOrder = data.order ?? {
          referenceCode: 'SUBMITTED',
          subtotalInr,
          discountInr: 0,
          totalInr,
        };
        const waUrl = waEnabled
          ? buildOrderWhatsappUrl({
              referenceCode: savedOrder.referenceCode,
              orderType: 'pickup',
              cleanPhone,
              total: savedOrder.totalInr,
            })
          : undefined;
        setConfirmedOrder({
          ...savedOrder,
          channel: 'pickup',
          orderType: 'pickup',
          whatsappUrl: waUrl,
        });
        onClearCart();
        if (waUrl) {
          window.open(waUrl, '_blank', 'noopener,noreferrer');
        }
      }
    } catch {
      setError('Network error while submitting your pre-order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs">
      <div
        className="w-full max-w-md bg-[#FFF8ED] h-full flex flex-col shadow-2xl border-l border-[#30251E]/15"
        role="dialog"
        aria-modal="true"
        aria-label="Order Cart"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#30251E]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#F57C00]" />
            <h2 className="font-display text-xl font-bold text-[#30251E]">Your Order</h2>
          </div>
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            className="p-2 rounded-lg hover:bg-[#F7EFE2] text-[#30251E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {confirmedOrder ? (
            <div className="bg-white rounded-2xl border border-emerald-200 p-6 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#2E7D32] mx-auto" />
              <div>
                <p className="text-xs font-semibold text-[#2E7D32]">
                  {confirmedOrder.orderType === 'delivery'
                    ? 'Delivery Order Saved'
                    : confirmedOrder.channel === 'whatsapp'
                    ? 'Pickup WhatsApp Order Saved'
                    : 'Pickup Pre-Order Received'}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#30251E] mt-1">
                  Ref: <span className="font-mono">{confirmedOrder.referenceCode}</span>
                </h3>
              </div>
              <p className="text-sm text-[#30251E]/80 leading-relaxed">
                Thank you, <strong>{customerName}</strong>! Your{' '}
                <strong>{confirmedOrder.orderType === 'delivery' ? 'DELIVERY' : 'PICKUP'}</strong>{' '}
                order for{' '}
                <strong className="tabular-nums">
                  {pickupDate} at {format12Hour(pickupTime)}
                </strong>{' '}
                has been saved and sent to our kitchen.
              </p>
              <div className="p-3 rounded-xl bg-[#F7EFE2]/70 border border-[#30251E]/10 text-xs space-y-1 text-left">
                <div className="flex justify-between">
                  <span className="text-[#30251E]/75">Order Type</span>
                  <span className="font-bold text-[#30251E]">
                    {confirmedOrder.orderType === 'delivery' ? 'DELIVERY' : 'PICKUP'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#30251E]/75">Subtotal</span>
                  <span className="font-mono tabular-nums font-semibold">
                    ₹{confirmedOrder.subtotalInr}
                  </span>
                </div>
                {confirmedOrder.discountInr > 0 && (
                  <div className="flex justify-between text-[#2E7D32] font-semibold">
                    <span>Discount Applied</span>
                    <span className="font-mono tabular-nums">-₹{confirmedOrder.discountInr}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-[#30251E]/10 font-bold text-sm">
                  <span>Payable Total</span>
                  <span className="font-mono tabular-nums text-[#D96500]">
                    ₹{confirmedOrder.totalInr}
                  </span>
                </div>
              </div>
              {waEnabled && confirmedOrder.whatsappUrl && (
                <a
                  href={confirmedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-xl bg-[#25D366] hover:bg-[#1EB958] text-[#0E2414] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {confirmedOrder.channel === 'pickup'
                      ? 'Send Pickup Details on WhatsApp'
                      : 'Open WhatsApp Message'}
                  </span>
                </a>
              )}
              <div className="p-3 rounded-xl bg-[#FFF8ED] border border-[#F57C00]/25 text-xs text-[#30251E]/80">
                <strong>Important:</strong> Your {confirmedOrder.orderType === 'delivery' ? 'delivery' : 'pickup'} order is confirmed only after our restaurant team accepts it. Need quick confirmation? Call{' '}
                <span className="font-mono font-semibold">{settings.phone}</span>
                {waEnabled ? ` or message us on WhatsApp (${waDisplay}).` : '.'}
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="w-full py-3 rounded-xl bg-[#30251E] text-[#FFF8ED] text-sm font-semibold cursor-pointer"
              >
                Back to Menu
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#30251E]/10 p-8 text-center">
              <ShoppingBag className="w-10 h-10 text-[#F57C00]/60 mx-auto mb-3" />
              <p className="font-display text-lg font-bold text-[#30251E]">Your cart is empty</p>
              <p className="text-sm text-[#30251E]/70 mt-1">
                Browse our biryanis, starters, and curries to add dishes for WhatsApp or pickup ordering.
              </p>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="bg-white rounded-2xl border border-[#30251E]/10 divide-y divide-[#30251E]/10">
                {cart.map((line) => (
                  <div key={line.menuItem.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm text-[#30251E] truncate">
                        {line.menuItem.name}
                      </p>
                      <p className="font-mono tabular-nums text-xs text-[#30251E]/65 mt-0.5">
                        ₹{line.menuItem.priceInr} each
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center gap-1.5 bg-[#FFF8ED] border border-[#30251E]/15 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.menuItem.id, -1)}
                          className="w-7 h-7 rounded-md bg-white flex items-center justify-center text-[#30251E] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono tabular-nums text-xs font-bold w-5 text-center">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.menuItem.id, 1)}
                          className="w-7 h-7 rounded-md bg-[#F57C00] text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono tabular-nums text-sm font-bold text-[#30251E] min-w-[54px] text-right">
                        ₹{line.menuItem.priceInr * line.quantity}
                      </span>

                      <button
                        type="button"
                        aria-label={`Remove ${line.menuItem.name}`}
                        onClick={() => onRemoveItem(line.menuItem.id)}
                        className="p-1.5 text-[#30251E]/40 hover:text-[#C62828] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="p-4 space-y-1.5 bg-[#F7EFE2]/60">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#30251E]">Estimated Total</span>
                    <span className="font-mono tabular-nums text-xl font-bold text-[#D96500]">
                      ₹{totalInr}
                    </span>
                  </div>
                </div>
              </div>

              {/* Channel Selector */}
              {waEnabled ? (
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7EFE2] rounded-xl border border-[#30251E]/10">
                  <button
                    type="button"
                    onClick={() => {
                      setOrderMode('whatsapp');
                      setError(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      orderMode === 'whatsapp'
                        ? 'bg-[#30251E] text-[#FFF8ED]'
                        : 'text-[#30251E]/75'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                    <span>WhatsApp Order</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderMode('pickup');
                      setError(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      orderMode === 'pickup'
                        ? 'bg-[#30251E] text-[#FFF8ED]'
                        : 'text-[#30251E]/75'
                    }`}
                  >
                    <CalendarClock className="w-3.5 h-3.5 text-[#FFC247]" />
                    <span>Pickup Pre-Order</span>
                  </button>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-[#F7EFE2] border border-[#30251E]/10 flex items-center justify-center gap-2 text-xs font-semibold text-[#30251E]">
                  <CalendarClock className="w-3.5 h-3.5 text-[#F57C00]" />
                  <span>Online Pickup Pre-Order</span>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#C62828] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Checkout Form */}
              <form id="cart-checkout-form" onSubmit={handleCheckout} className="space-y-3.5">
                {orderMode === 'whatsapp' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      Order Type *
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7EFE2] rounded-xl border border-[#30251E]/10">
                      <button
                        type="button"
                        onClick={() => {
                          setFulfillmentType('pickup');
                          setError(null);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          fulfillmentType === 'pickup'
                            ? 'bg-[#30251E] text-[#FFF8ED]'
                            : 'text-[#30251E]/75'
                        }`}
                      >
                        Pickup
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFulfillmentType('delivery');
                          setError(null);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          fulfillmentType === 'delivery'
                            ? 'bg-[#30251E] text-[#FFF8ED]'
                            : 'text-[#30251E]/75'
                        }`}
                      >
                        Delivery
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#30251E] mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#30251E] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit Indian mobile"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                  />
                </div>

                {orderMode === 'whatsapp' && fulfillmentType === 'delivery' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      Delivery Address *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Flat/house no., street, landmark..."
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      {orderMode === 'whatsapp' && fulfillmentType === 'delivery'
                        ? 'Preferred Date *'
                        : 'Pickup Date *'}
                    </label>
                    <input
                      type="date"
                      required
                      min={istStatus.currentDateIst}
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      {orderMode === 'whatsapp' && fulfillmentType === 'delivery'
                        ? 'Preferred Time (IST) *'
                        : 'Pickup Time (IST) *'}
                    </label>
                    <input
                      type="time"
                      required
                      min={settings.openTimeIst}
                      max={settings.closeTimeIst}
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#30251E] mb-1">
                    Special Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Spice level, extra raita, cutlery notes..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[#F7EFE2] border border-[#30251E]/10 text-xs text-[#30251E]/80 leading-relaxed">
                  {orderMode === 'whatsapp' && waEnabled
                    ? `Order is confirmed only after Guma Gumalu acknowledges your ${fulfillmentType} message on WhatsApp (${waDisplay}).`
                    : `Pickup orders are confirmed only after restaurant acceptance.${
                        waEnabled ? ` Order details will also be sent to WhatsApp (${waDisplay}).` : ''
                      } Hours: ${format12Hour(settings.openTimeIst)} – ${format12Hour(
                        settings.closeTimeIst
                      )} IST. Payment is settled at pickup.`}
                </div>
              </form>
            </>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {!confirmedOrder && cart.length > 0 && (
          <div className="p-5 bg-white border-t border-[#30251E]/10">
            <button
              type="submit"
              form="cart-checkout-form"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-[#F57C00] hover:bg-[#D96500] disabled:opacity-60 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {orderMode === 'whatsapp' ? (
                <>
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Saving Order...'
                      : `Send Order on WhatsApp (₹${totalInr})`}
                  </span>
                </>
              ) : (
                <>
                  <CalendarClock className="w-4 h-4" />
                  <span>
                    {submitting ? 'Submitting Pre-Order...' : `Submit Pickup Pre-Order (₹${totalInr})`}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
