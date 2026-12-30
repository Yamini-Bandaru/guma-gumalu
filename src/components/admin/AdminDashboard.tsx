import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Award,
  Check,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  MessageCircle,
  MessageSquare,
  Plus,
  QrCode,
  Settings as SettingsIcon,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../../lib/firebase.ts';
import { formatWhatsappDisplay, normalizeWhatsappNumber } from '../../lib/validation.ts';
import type {
  CustomerReview,
  GalleryImage,
  LoyaltyStatusResponse,
  MenuCategory,
  MenuItem,
  OrderRecord,
  RestaurantSettings,
  TodaysSpecial,
} from '../../types/restaurant.ts';
import { QrMenuPanel } from './QrMenuPanel.tsx';

type AdminTab =
  | 'overview'
  | 'menu'
  | 'specials'
  | 'orders'
  | 'customers'
  | 'loyalty'
  | 'feedback'
  | 'gallery'
  | 'settings';

interface AdminDashboardProps {
  onBackToStore: () => void;
  onDataUpdated: () => void;
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({ onBackToStore, onDataUpdated }: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminVerified, setAdminVerified] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Module Data States
  const [overview, setOverview] = useState<{
    stats: Record<string, number>;
    recentOrders: OrderRecord[];
    recentFeedback: CustomerReview[];
  } | null>(null);

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCatFilter, setMenuCatFilter] = useState<number | 'all'>('all');

  const [specials, setSpecials] = useState<TodaysSpecial[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersWhatsappEnabled, setOrdersWhatsappEnabled] = useState(true);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [awardingOrderId, setAwardingOrderId] = useState<number | null>(null);

  const [customers, setCustomers] = useState<
    Array<{
      id: number;
      name: string;
      phone: string;
      birthday: string;
      whatsappConsent: boolean;
      optedOut: boolean;
      orderCount?: number;
      totalSpentInr?: number;
      loyalty: {
        pointsBalance: number;
        completedMealsCount: number;
        freeMealsRedeemed: number;
      } | null;
    }>
  >([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    birthday: '',
    whatsappConsent: false,
  });
  const [selectedCustomerHistory, setSelectedCustomerHistory] = useState<{
    id: number;
    name: string;
    phone: string;
  } | null>(null);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [customerOrdersLoading, setCustomerOrdersLoading] = useState(false);

  const [feedbackList, setFeedbackList] = useState<CustomerReview[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [adminList, setAdminList] = useState<Array<{ id: number; email: string; name: string; role: string }>>([]);

  // Forms
  const [newCatName, setNewCatName] = useState('');
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [newSpecial, setNewSpecial] = useState({
    dishName: '',
    description: '',
    regularPriceInr: 320,
    specialPriceInr: 280,
    offerLabel: "Chef's Freshly Prepared Pick",
    imageUrl: '',
    startsAt: '',
    endsAt: '',
    isAvailable: true,
    isPublished: true,
  });

  const [loyaltyPhone, setLoyaltyPhone] = useState('');
  const [loyaltyLookupResult, setLoyaltyLookupResult] =
    useState<LoyaltyStatusResponse | null>(null);

  const [newGallery, setNewGallery] = useState({
    title: '',
    category: 'Signature Biryanis',
    caption: '',
    imageUrl: '',
  });
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setAdminVerified(false);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      setAuthError(null);
      try {
        const res = await authFetch('/api/admin/me');
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          setAdminVerified(false);
          setAuthError(data.error ?? 'Not authorized as admin.');
        } else {
          setAdminVerified(true);
        }
      } catch {
        setAdminVerified(false);
        setAuthError('Unable to verify admin session.');
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const loadTabData = useCallback(
    async (tab: AdminTab) => {
      if (!adminVerified) return;
      try {
        if (tab === 'overview') {
          const res = await authFetch('/api/admin/overview');
          if (res.ok) setOverview(await res.json());
        } else if (tab === 'menu') {
          const res = await authFetch('/api/admin/menu');
          if (res.ok) {
            const d = (await res.json()) as { categories: MenuCategory[]; items: MenuItem[] };
            setCategories(d.categories);
            setMenuItems(d.items);
          }
        } else if (tab === 'specials') {
          const res = await authFetch('/api/admin/specials');
          if (res.ok) {
            const d = (await res.json()) as { specials: TodaysSpecial[] };
            setSpecials(d.specials);
          }
        } else if (tab === 'orders') {
          const res = await authFetch('/api/admin/orders');
          if (res.ok) {
            const d = (await res.json()) as {
              orders: OrderRecord[];
              whatsappNotificationsEnabled?: boolean;
              whatsappNumber?: string;
            };
            setOrders(d.orders);
            if (typeof d.whatsappNotificationsEnabled === 'boolean') {
              setOrdersWhatsappEnabled(d.whatsappNotificationsEnabled);
            }
          }
        } else if (tab === 'customers') {
          const res = await authFetch('/api/admin/customers');
          if (res.ok) {
            const d = await res.json();
            setCustomers(d.customers);
          }
        } else if (tab === 'loyalty') {
          const res = await authFetch('/api/admin/settings');
          if (res.ok) {
            const d = await res.json();
            setSettings(d.settings);
          }
        } else if (tab === 'feedback') {
          const res = await authFetch('/api/admin/feedback');
          if (res.ok) {
            const d = await res.json();
            setFeedbackList(d.feedback);
          }
        } else if (tab === 'gallery') {
          const res = await authFetch('/api/admin/gallery');
          if (res.ok) {
            const d = await res.json();
            setGallery(d.gallery);
          }
        } else if (tab === 'settings') {
          const res = await authFetch('/api/admin/settings');
          if (res.ok) {
            const d = await res.json();
            setSettings(d.settings);
            setAdminList(d.admins);
          }
        }
      } catch (err) {
        console.error('Load tab error:', err);
      }
    },
    [adminVerified]
  );

  useEffect(() => {
    void loadTabData(activeTab);
  }, [activeTab, loadTabData]);

  const handleImageFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onUploaded: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await authFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, fileName: file.name }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        showToast(data.error ?? 'Image upload failed');
      } else {
        onUploaded(data.url);
        showToast('Image uploaded successfully');
      }
    } catch {
      showToast('Failed to upload image');
    }
  };

  // --- Menu Handlers ---
  const handleSaveMenuItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const isEdit = Boolean(editingItem.id);
    const res = await authFetch(
      isEdit ? `/api/admin/menu/items/${editingItem.id}` : '/api/admin/menu/items',
      {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(editingItem),
      }
    );
    if (res.ok) {
      showToast(isEdit ? 'Dish updated' : 'Dish added');
      setEditingItem(null);
      await loadTabData('menu');
      onDataUpdated();
    } else {
      const d = await res.json();
      showToast(d.error ?? 'Failed to save dish');
    }
  };

  const handleToggleItemAvailability = async (item: MenuItem) => {
    const res = await authFetch(`/api/admin/menu/items/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    if (res.ok) {
      await loadTabData('menu');
      onDataUpdated();
    }
  };

  const handleDeleteItem = async (id: number) => {
    const res = await authFetch(`/api/admin/menu/items/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Dish deleted');
      await loadTabData('menu');
      onDataUpdated();
    } else {
      const d = await res.json();
      showToast(d.error ?? 'Could not delete dish');
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await authFetch('/api/admin/menu/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCatName.trim() }),
    });
    if (res.ok) {
      setNewCatName('');
      showToast('Category added');
      await loadTabData('menu');
      onDataUpdated();
    }
  };

  // --- Order Status Handler ---
  const handleOrderStatus = async (orderId: number, status: string) => {
    const res = await authFetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const d = (await res.json()) as { order?: OrderRecord };
      if (status === 'accepted' && d.order && d.order.discountInr > 0) {
        showToast(`Order accepted with ₹${d.order.discountInr} birthday discount applied!`);
      } else {
        showToast(`Order marked as ${status}`);
      }
      await loadTabData('orders');
    } else {
      const d = await res.json();
      showToast(d.error ?? 'Failed to update order');
    }
  };

  const handleAwardOrderLoyalty = async (orderId: number) => {
    setAwardingOrderId(orderId);
    try {
      const res = await authFetch(`/api/admin/orders/${orderId}/award-loyalty`, {
        method: 'POST',
      });
      const d = (await res.json()) as { message?: string; error?: string };
      if (res.ok) {
        showToast(d.message ?? '+1 loyalty point awarded!');
      } else {
        showToast(d.error ?? 'Could not award loyalty point');
      }
      await loadTabData('orders');
    } catch {
      showToast('Network error while awarding loyalty point');
    } finally {
      setAwardingOrderId(null);
    }
  };

  // --- Customers Handlers ---
  const handleAddCustomer = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/customers', {
      method: 'POST',
      body: JSON.stringify(newCustomer),
    });
    const d = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      showToast(d.error ?? 'Failed to add customer');
      return;
    }
    showToast(d.message ?? 'Customer added!');
    setNewCustomer({
      name: '',
      phone: '',
      birthday: '',
      whatsappConsent: false,
    });
    setShowAddCustomer(false);
    await loadTabData('customers');
  };

  const handleOpenCustomerOrders = async (customer: {
    id: number;
    name: string;
    phone: string;
  }) => {
    setSelectedCustomerHistory(customer);
    setCustomerOrders([]);
    setCustomerOrdersLoading(true);
    try {
      const res = await authFetch(`/api/admin/customers/${customer.id}/orders`);
      if (res.ok) {
        const d = (await res.json()) as { orders: OrderRecord[] };
        setCustomerOrders(d.orders);
      } else {
        showToast('Failed to load order history');
      }
    } catch {
      showToast('Failed to load order history');
    } finally {
      setCustomerOrdersLoading(false);
    }
  };

  // --- Loyalty Lookup & Adjust ---
  const handleAdminLoyaltyLookup = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/loyalty/${encodeURIComponent(loyaltyPhone.trim())}`);
    if (res.ok) {
      setLoyaltyLookupResult(await res.json());
    } else {
      const d = await res.json();
      showToast(d.error ?? 'Invalid mobile number');
    }
  };

  const handleLoyaltyAction = async (
    action: 'add_meal' | 'redeem_free_meal',
    orderId?: number
  ) => {
    const selectedCustomerId = loyaltyLookupResult?.customer?.id;
    const res = await authFetch('/api/admin/loyalty/adjust', {
      method: 'POST',
      body: JSON.stringify({
        phone: loyaltyPhone.trim(),
        customerId: selectedCustomerId,
        action,
        orderId,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error ?? 'Action failed');
    } else {
      showToast(d.message ?? 'Updated');
      const idQuery = selectedCustomerId ? `?customerId=${selectedCustomerId}` : '';
      const refresh = await fetch(
        `/api/loyalty/${encodeURIComponent(loyaltyPhone.trim())}${idQuery}`
      );
      if (refresh.ok) setLoyaltyLookupResult(await refresh.json());
    }
  };

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (menuCatFilter !== 'all' && item.categoryId !== menuCatFilter) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, menuCatFilter, menuSearch]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [customers, customerSearch]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  // --- Auth Gate Screen ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-[#30251E]/10 p-8 text-center max-w-sm w-full">
          <p className="font-display text-lg font-bold text-[#30251E]">
            Verifying Admin Session...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !adminVerified) {
    return (
      <div className="min-h-screen bg-[#1E1612] text-[#FFF8ED] flex items-center justify-center p-6">
        <div className="bg-[#FFF8ED] text-[#30251E] rounded-2xl p-8 max-w-md w-full shadow-2xl space-y-5">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#30251E]/70 hover:text-[#F57C00] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Restaurant Website</span>
          </button>

          <div>
            <p className="text-xs font-semibold text-[#D96500]">Owner &amp; Staff Portal</p>
            <h1 className="font-display text-2xl font-bold mt-1">
              Guma Gumalu Admin Dashboard
            </h1>
            <p className="text-sm text-[#30251E]/75 mt-2">
              Sign in with your authorized Google account to manage the digital menu, pickup orders, loyalty points, and settings.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#C62828]">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full py-3 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            {user && (
              <button
                type="button"
                onClick={() => void logOut()}
                className="w-full py-2.5 rounded-xl border border-[#30251E]/15 text-xs font-semibold text-[#30251E] hover:bg-[#F7EFE2] cursor-pointer"
              >
                Sign out ({user.email})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Pickup Orders', icon: ShoppingBag },
    { id: 'menu', label: 'Menu & Prices', icon: UtensilsCrossed },
    { id: 'specials', label: "Today's Special", icon: Sparkles },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'loyalty', label: 'Loyalty Program', icon: Award },
    { id: 'feedback', label: 'Reviews', icon: MessageSquare },
    { id: 'gallery', label: 'Photo Gallery', icon: ImageIcon },
    { id: 'settings', label: 'Settings & QR Menu', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#1E1612] text-[#FFF8ED] flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="font-display text-lg font-bold text-[#FFC247]">Guma Gumalu</p>
            <p className="text-[11px] text-[#FFF8ED]/65">Management Console</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-white/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F57C00] text-white'
                    : 'text-[#FFF8ED]/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#FFF8ED] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>View Live Website</span>
          </button>
          <button
            type="button"
            onClick={() => void logOut()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#FFF8ED]/70 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out ({user.email?.split('@')[0]})</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-neutral-200"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900">
              Admin / {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          {toast && (
            <div className="px-3.5 py-1.5 rounded-lg bg-[#30251E] text-[#FFC247] text-xs font-semibold">
              {toast}
            </div>
          )}
        </header>

        <main className="p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Customers', value: overview.stats.totalCustomers },
                  { label: 'Loyalty Members', value: overview.stats.loyaltyMembers },
                  { label: 'Pending Orders', value: overview.stats.pendingOrders },
                  { label: 'Completed Orders', value: overview.stats.completedOrders },
                  { label: 'Total Orders', value: overview.stats.totalOrders },
                  { label: 'Total Reviews', value: overview.stats.totalFeedback },
                  { label: 'Pending Reviews', value: overview.stats.pendingFeedback },
                  { label: 'Avg Guest Rating', value: `${overview.stats.averageRating || 0} / 5` },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white rounded-xl border border-neutral-200 p-4"
                  >
                    <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-neutral-200 p-5">
                  <h3 className="font-semibold text-sm text-slate-900 mb-3">Recent Pickup Orders</h3>
                  {overview.recentOrders.length === 0 ? (
                    <p className="text-xs text-slate-500">No pickup pre-orders received yet.</p>
                  ) : (
                    <div className="divide-y divide-neutral-100">
                      {overview.recentOrders.map((o) => (
                        <div key={o.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-mono font-semibold">{o.referenceCode}</span> ·{' '}
                            <span>{o.customerName}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono tabular-nums font-semibold">₹{o.totalInr}</span>
                            <span className="uppercase text-[11px] font-semibold text-[#D96500]">
                              {o.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl border border-neutral-200 p-5">
                  <h3 className="font-semibold text-sm text-slate-900 mb-3">Recent Feedback</h3>
                  {overview.recentFeedback.length === 0 ? (
                    <p className="text-xs text-slate-500">No customer reviews submitted yet.</p>
                  ) : (
                    <div className="divide-y divide-neutral-100">
                      {overview.recentFeedback.map((f) => (
                        <div key={f.id} className="py-2.5 text-xs">
                          <div className="flex justify-between font-semibold">
                            <span>{f.customerName}</span>
                            <span className="font-mono tabular-nums">{f.overallRating}/5 ★</span>
                          </div>
                          <p className="text-slate-600 mt-0.5 line-clamp-1">{f.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. MENU MANAGEMENT */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-neutral-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search dish name..."
                    className="px-3.5 py-2 rounded-lg border border-neutral-200 text-sm w-56"
                  />
                  <select
                    value={menuCatFilter}
                    onChange={(e) =>
                      setMenuCatFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    className="px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <form onSubmit={handleAddCategory} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="New category"
                      className="px-3 py-2 rounded-lg border border-neutral-200 text-xs w-36"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-lg border border-neutral-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      + Category
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() =>
                      setEditingItem({
                        categoryId: categories[0]?.id ?? 1,
                        name: '',
                        description: '',
                        priceInr: 0,
                        isVeg: false,
                        isBestseller: false,
                        isChefSpecial: false,
                        isAvailable: true,
                        isPricePending: false,
                        imageUrl: '',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F57C00] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Dish</span>
                  </button>
                </div>
              </div>

              {editingItem && (
                <form
                  onSubmit={handleSaveMenuItem}
                  className="bg-white rounded-xl border border-[#F57C00]/40 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base">
                      {editingItem.id ? `Edit: ${editingItem.name}` : 'Add New Menu Item'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingItem(null)}
                      className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Dish Name *</label>
                      <input
                        type="text"
                        required
                        value={editingItem.name ?? ''}
                        onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Category *</label>
                      <select
                        value={editingItem.categoryId ?? ''}
                        onChange={(e) =>
                          setEditingItem({ ...editingItem, categoryId: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Price (₹ INR)</label>
                      <input
                        type="number"
                        min={0}
                        value={editingItem.priceInr ?? 0}
                        onChange={(e) =>
                          setEditingItem({
                            ...editingItem,
                            priceInr: Number(e.target.value),
                            isPricePending: Number(e.target.value) <= 0,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Description</label>
                    <input
                      type="text"
                      value={editingItem.description ?? ''}
                      onChange={(e) =>
                        setEditingItem({ ...editingItem, description: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingItem.isVeg)}
                        onChange={(e) => setEditingItem({ ...editingItem, isVeg: e.target.checked })}
                      />
                      <span>Pure Veg</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingItem.isBestseller)}
                        onChange={(e) =>
                          setEditingItem({ ...editingItem, isBestseller: e.target.checked })
                        }
                      />
                      <span>Bestseller</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingItem.isChefSpecial)}
                        onChange={(e) =>
                          setEditingItem({ ...editingItem, isChefSpecial: e.target.checked })
                        }
                      />
                      <span>Chef’s Special</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingItem.isAvailable !== false}
                        onChange={(e) =>
                          setEditingItem({ ...editingItem, isAvailable: e.target.checked })
                        }
                      />
                      <span>Available for Order</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-200 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Dish Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleImageFileUpload(e, (url) =>
                            setEditingItem((prev) => (prev ? { ...prev, imageUrl: url } : prev))
                          )
                        }
                      />
                    </label>
                    {editingItem.imageUrl && (
                      <span className="text-xs text-emerald-700 font-mono truncate max-w-xs">
                        {editingItem.imageUrl}
                      </span>
                    )}
                    <button
                      type="submit"
                      className="ml-auto px-5 py-2 rounded-lg bg-[#30251E] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save Dish
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-neutral-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Dish</th>
                      <th className="py-3 px-4 font-semibold">Category</th>
                      <th className="py-3 px-4 font-semibold text-right">Price</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredMenu.map((item) => {
                      const cat = categories.find((c) => c.id === item.categoryId)?.name ?? '';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {item.name}
                            <span className="ml-2 text-[11px] text-slate-500">
                              {item.isVeg ? 'Veg' : 'Non-Veg'}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{cat}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                            {item.isPricePending || item.priceInr <= 0
                              ? 'Pending'
                              : `₹${item.priceInr}`}
                          </td>
                          <td className="py-2.5 px-4">
                            <button
                              type="button"
                              onClick={() => void handleToggleItemAvailability(item)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                item.isAvailable
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {item.isAvailable ? 'Available' : 'Unavailable'}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => setEditingItem(item)}
                              className="text-xs font-semibold text-[#D96500] hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteItem(item.id)}
                              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. TODAY'S SPECIAL */}
          {activeTab === 'specials' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authFetch('/api/admin/specials', {
                    method: 'POST',
                    body: JSON.stringify(newSpecial),
                  });
                  if (res.ok) {
                    showToast("Today's Special published!");
                    setNewSpecial({
                      dishName: '',
                      description: '',
                      regularPriceInr: 320,
                      specialPriceInr: 280,
                      offerLabel: "Chef's Freshly Prepared Pick",
                      imageUrl: '',
                      startsAt: '',
                      endsAt: '',
                      isAvailable: true,
                      isPublished: true,
                    });
                    await loadTabData('specials');
                    onDataUpdated();
                  }
                }}
                className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4"
              >
                <h3 className="font-bold text-base">Create / Schedule Today’s Special</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Dish Name *</label>
                    <input
                      type="text"
                      required
                      value={newSpecial.dishName}
                      onChange={(e) => setNewSpecial({ ...newSpecial, dishName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Regular Price (₹)</label>
                    <input
                      type="number"
                      required
                      value={newSpecial.regularPriceInr}
                      onChange={(e) =>
                        setNewSpecial({ ...newSpecial, regularPriceInr: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Special Offer Price (₹)</label>
                    <input
                      type="number"
                      required
                      value={newSpecial.specialPriceInr}
                      onChange={(e) =>
                        setNewSpecial({ ...newSpecial, specialPriceInr: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Description *</label>
                  <textarea
                    required
                    rows={2}
                    value={newSpecial.description}
                    onChange={(e) => setNewSpecial({ ...newSpecial, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Offer Label</label>
                    <input
                      type="text"
                      value={newSpecial.offerLabel}
                      onChange={(e) => setNewSpecial({ ...newSpecial, offerLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Start Date (Optional)</label>
                    <input
                      type="date"
                      value={newSpecial.startsAt}
                      onChange={(e) => setNewSpecial({ ...newSpecial, startsAt: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">End Date (Optional)</label>
                    <input
                      type="date"
                      value={newSpecial.endsAt}
                      onChange={(e) => setNewSpecial({ ...newSpecial, endsAt: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-200 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageFileUpload(e, (url) =>
                          setNewSpecial((p) => ({ ...p, imageUrl: url }))
                        )
                      }
                    />
                  </label>
                  <button
                    type="submit"
                    className="ml-auto px-5 py-2.5 rounded-lg bg-[#F57C00] text-white text-xs font-semibold cursor-pointer"
                  >
                    Publish Special
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {specials.map((sp) => (
                  <div
                    key={sp.id}
                    className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <h4 className="font-bold text-sm">{sp.dishName}</h4>
                      <p className="text-xs text-slate-600 mt-0.5">{sp.description}</p>
                      <p className="font-mono text-xs mt-1 text-[#D96500]">
                        ₹{sp.specialPriceInr} (Regular ₹{sp.regularPriceInr}) · {sp.offerLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/specials/${sp.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ isAvailable: !sp.isAvailable }),
                          });
                          await loadTabData('specials');
                          onDataUpdated();
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          sp.isAvailable
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {sp.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/specials/${sp.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ isPublished: !sp.isPublished }),
                          });
                          await loadTabData('specials');
                          onDataUpdated();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold cursor-pointer"
                      >
                        {sp.isPublished ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/specials/${sp.id}`, { method: 'DELETE' });
                          await loadTabData('specials');
                          onDataUpdated();
                        }}
                        className="p-1.5 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. ORDER MANAGEMENT */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['all', 'pending', 'accepted', 'preparing', 'ready', 'completed', 'rejected'].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-[#30251E] text-white'
                          : 'bg-white border border-neutral-200 text-slate-700'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center text-sm text-slate-500">
                  No orders in this status.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((o) => (
                    <div
                      key={o.id}
                      className="bg-white rounded-xl border border-neutral-200 p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-sm text-slate-900">
                            {o.referenceCode}
                          </span>
                          <span
                            className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                              o.channel === 'whatsapp'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-neutral-200'
                            }`}
                          >
                            {o.channel === 'whatsapp' ? 'WhatsApp' : 'Pickup'}
                          </span>
                          <span className="ml-1 text-sm font-semibold">{o.customerName}</span>
                          <span className="font-mono text-xs text-slate-500">
                            +91 {o.customerPhone}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs text-slate-600">
                            Pickup: {o.pickupDate} {o.pickupTime} IST
                          </span>
                          <div className="text-right">
                            {o.discountInr > 0 && (
                              <span className="font-mono text-xs text-slate-400 line-through mr-1.5">
                                ₹{o.subtotalInr}
                              </span>
                            )}
                            <span className="font-mono font-bold text-base text-[#D96500]">
                              ₹{o.totalInr}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded-lg p-3 text-xs space-y-1">
                        {o.items.map((item) => (
                          <div key={item.id} className="flex justify-between">
                            <span>
                              {item.itemName} × {item.quantity}
                            </span>
                            <span className="font-mono tabular-nums">₹{item.lineTotalInr}</span>
                          </div>
                        ))}
                        {o.discountInr > 0 && (
                          <div className="flex justify-between pt-1 border-t border-neutral-200 text-emerald-700 font-semibold">
                            <span>Discount Applied</span>
                            <span className="font-mono tabular-nums">-₹{o.discountInr}</span>
                          </div>
                        )}
                        {o.specialInstructions && (
                          <p className="pt-1 text-amber-800 font-medium">
                            Note: {o.specialInstructions}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-xs font-semibold uppercase text-slate-600">
                          Status: <strong className="text-[#D96500]">{o.status}</strong>
                          {o.loyaltyAwarded ? ' · Loyalty Point Credited' : ''}
                          {o.discountInr > 0 ? ` · Saved ₹${o.discountInr}` : ''}
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          {ordersWhatsappEnabled && (
                            <a
                              href={`https://wa.me/91${o.customerPhone}?text=${encodeURIComponent(
                                `Hello ${o.customerName}, regarding your Guma Gumalu pickup order ${o.referenceCode}: your order status is currently "${o.status}" (Total: ₹${o.totalInr}).`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              WhatsApp Customer
                            </a>
                          )}
                          {o.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleOrderStatus(o.id, 'accepted')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleOrderStatus(o.id, 'rejected')}
                                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {(o.status === 'accepted' || o.status === 'preparing') && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleOrderStatus(
                                  o.id,
                                  o.status === 'accepted' ? 'preparing' : 'ready'
                                )
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#F57C00] text-white text-xs font-semibold cursor-pointer"
                            >
                              Mark {o.status === 'accepted' ? 'Preparing' : 'Ready for Pickup'}
                            </button>
                          )}
                          {(o.status === 'ready' || o.status === 'accepted' || o.status === 'preparing') && (
                            <button
                              type="button"
                              onClick={() => void handleOrderStatus(o.id, 'completed')}
                              className="px-3 py-1.5 rounded-lg bg-[#30251E] text-white text-xs font-semibold cursor-pointer"
                            >
                              Mark Completed
                            </button>
                          )}
                          {o.status === 'completed' && !o.loyaltyAwarded && (
                            <button
                              type="button"
                              disabled={awardingOrderId === o.id}
                              onClick={() => void handleAwardOrderLoyalty(o.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F57C00] hover:bg-[#D96500] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>
                                {awardingOrderId === o.id
                                  ? 'Awarding...'
                                  : 'Award Loyalty Point'}
                              </span>
                            </button>
                          )}
                          {o.status === 'completed' && o.loyaltyAwarded && (
                            <button
                              type="button"
                              disabled
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold cursor-default"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Point Awarded</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. CUSTOMERS */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customers by name or phone..."
                  className="px-3.5 py-2 rounded-lg border border-neutral-200 text-sm w-64"
                />
                <button
                  type="button"
                  onClick={() => setShowAddCustomer((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F57C00] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Customer</span>
                </button>
              </div>

              {showAddCustomer && (
                <form
                  onSubmit={handleAddCustomer}
                  className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4"
                >
                  <h3 className="font-bold text-sm">Add New Customer</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Customer Name *</label>
                      <input
                        type="text"
                        required
                        value={newCustomer.name}
                        onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                        placeholder="Full name"
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        value={newCustomer.phone}
                        onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                        placeholder="10-digit Indian mobile"
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Birthday (Optional)</label>
                      <input
                        type="date"
                        value={newCustomer.birthday}
                        onChange={(e) => setNewCustomer({ ...newCustomer, birthday: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-5 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newCustomer.whatsappConsent}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, whatsappConsent: e.target.checked })
                        }
                      />
                      <span>WhatsApp offers consent</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#30251E] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddCustomer(false)}
                      className="px-4 py-2 rounded-lg border border-neutral-200 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-neutral-200">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Name</th>
                      <th className="py-3 px-4 font-semibold">Mobile</th>
                      <th className="py-3 px-4 font-semibold">Birthday</th>
                      <th className="py-3 px-4 font-semibold">WhatsApp Consent</th>
                      <th className="py-3 px-4 font-semibold text-right">Loyalty Points</th>
                      <th className="py-3 px-4 font-semibold text-right">Order History</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                          No customers found.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 px-4 font-medium">{c.name}</td>
                          <td className="py-2.5 px-4 font-mono">+91 {c.phone}</td>
                          <td className="py-2.5 px-4 font-mono">{c.birthday || '—'}</td>
                          <td className="py-2.5 px-4">
                            {c.optedOut
                              ? 'Opted Out'
                              : c.whatsappConsent
                              ? 'Opted In'
                              : 'No Consent'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold">
                            {c.loyalty?.pointsBalance ?? 0} pts
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                void handleOpenCustomerOrders({
                                  id: c.id,
                                  name: c.name,
                                  phone: c.phone,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-200 bg-white hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
                            >
                              <ShoppingBag className="w-3 h-3 text-[#F57C00]" />
                              <span>
                                {c.orderCount ?? 0}{' '}
                                {(c.orderCount ?? 0) === 1 ? 'order' : 'orders'}
                                {(c.totalSpentInr ?? 0) > 0 ? ` · ₹${c.totalSpentInr}` : ''}
                              </span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {selectedCustomerHistory && (
                <div
                  className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
                  role="dialog"
                  aria-modal="true"
                >
                  <div className="bg-white rounded-2xl border border-neutral-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
                    <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">
                          Order History — {selectedCustomerHistory.name}
                        </h3>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">
                          +91 {selectedCustomerHistory.phone}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCustomerHistory(null)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                        aria-label="Close order history"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-5 overflow-y-auto space-y-3">
                      {customerOrdersLoading ? (
                        <p className="text-xs text-slate-500 text-center py-6">
                          Loading order history...
                        </p>
                      ) : customerOrders.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">
                          No orders placed by this customer yet.
                        </p>
                      ) : (
                        customerOrders.map((order) => (
                          <div
                            key={order.id}
                            className="rounded-xl border border-neutral-200 p-4 space-y-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="font-mono font-bold text-slate-900">
                                  {order.referenceCode}
                                </span>
                                <span className="text-slate-500 ml-2">
                                  {order.pickupDate} at {order.pickupTime}
                                </span>
                              </div>
                              <span className="uppercase text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-[#D96500]">
                                {order.status}
                              </span>
                            </div>

                            {order.items && order.items.length > 0 && (
                              <div className="border-t border-neutral-100 pt-2 space-y-1 text-slate-700">
                                {order.items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-2"
                                  >
                                    <span>
                                      {item.quantity} × {item.itemName}
                                    </span>
                                    <span className="font-mono">₹{item.lineTotalInr}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="border-t border-neutral-100 pt-2 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-slate-500">
                                {order.discountInr > 0
                                  ? `Subtotal ₹${order.subtotalInr} · Birthday Discount -₹${order.discountInr}`
                                  : `Subtotal ₹${order.subtotalInr}`}
                              </span>
                              <span className="font-mono font-bold text-slate-900">
                                Total ₹{order.totalInr}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. LOYALTY MANAGEMENT */}
          {activeTab === 'loyalty' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
                <h3 className="font-bold text-base">Customer Points &amp; Reward Counter</h3>
                <form onSubmit={handleAdminLoyaltyLookup} className="flex flex-wrap gap-3">
                  <input
                    type="tel"
                    required
                    value={loyaltyPhone}
                    onChange={(e) => setLoyaltyPhone(e.target.value)}
                    placeholder="Search customer by 10-digit phone"
                    className="px-3.5 py-2.5 rounded-lg border border-neutral-200 text-sm w-64"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#F57C00] text-white text-xs font-semibold cursor-pointer"
                  >
                    Search Member
                  </button>
                </form>

                {loyaltyLookupResult && !loyaltyLookupResult.found && (
                  <p className="text-xs text-slate-600">No loyalty member found with that number.</p>
                )}

                {loyaltyLookupResult?.found && loyaltyLookupResult.customer && loyaltyLookupResult.account && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-neutral-200 space-y-4">
                    {loyaltyLookupResult.siblings && loyaltyLookupResult.siblings.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs pb-2 border-b border-neutral-200">
                        <span className="font-semibold text-slate-600">
                          Profiles sharing this phone:
                        </span>
                        {loyaltyLookupResult.siblings.map((sib) => (
                          <button
                            key={sib.id}
                            type="button"
                            onClick={async () => {
                              const r = await fetch(
                                `/api/loyalty/${encodeURIComponent(loyaltyLookupResult.customer!.phone)}?customerId=${sib.id}`
                              );
                              if (r.ok) {
                                setLoyaltyLookupResult(await r.json());
                              }
                            }}
                            className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                              sib.id === loyaltyLookupResult.customer!.id
                                ? 'bg-[#30251E] text-white'
                                : 'bg-white border border-neutral-300 text-slate-700'
                            }`}
                          >
                            {sib.name}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-base">{loyaltyLookupResult.customer.name}</p>
                        <p className="font-mono text-xs text-slate-600">
                          +91 {loyaltyLookupResult.customer.phone}
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <p className="text-xl font-bold text-[#D96500]">
                          {loyaltyLookupResult.account.pointsBalance} pts
                        </p>
                        <p className="text-xs text-slate-600">
                          Completed Meals: {loyaltyLookupResult.account.completedMealsCount} · Free Redeemed:{' '}
                          {loyaltyLookupResult.account.freeMealsRedeemed}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleLoyaltyAction('add_meal')}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        +1 Verified Meal Point
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleLoyaltyAction('redeem_free_meal')}
                        className="px-3.5 py-2 rounded-lg bg-[#30251E] text-white text-xs font-semibold cursor-pointer"
                      >
                        Redeem 11th Free Meal
                      </button>
                    </div>

                    {loyaltyLookupResult.orders && loyaltyLookupResult.orders.length > 0 && (
                      <div className="pt-3 border-t border-neutral-200 space-y-2">
                        <p className="text-xs font-bold text-slate-700">Recent Customer Orders</p>
                        <div className="space-y-1.5">
                          {loyaltyLookupResult.orders.map((ord) => (
                            <div
                              key={ord.id}
                              className="bg-white rounded-lg border border-neutral-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <span className="font-mono font-semibold">{ord.referenceCode}</span>
                                <span className="ml-2 text-slate-500 uppercase">{ord.status}</span>
                                {ord.discountInr > 0 && (
                                  <span className="ml-2 text-emerald-700 font-semibold">
                                    Discount: -₹{ord.discountInr}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-mono font-bold text-[#D96500]">
                                  {ord.discountInr > 0 && (
                                    <span className="text-slate-400 line-through mr-1">
                                      ₹{ord.subtotalInr}
                                    </span>
                                  )}
                                  ₹{ord.totalInr}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {settings && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/settings', {
                      method: 'PUT',
                      body: JSON.stringify({
                        loyaltyMealsRequired: settings.loyaltyMealsRequired,
                        allowStackedDiscounts: settings.allowStackedDiscounts,
                      }),
                    });
                    const d = (await res.json()) as {
                      settings?: RestaurantSettings;
                      error?: string;
                    };
                    if (res.ok) {
                      if (d.settings) setSettings(d.settings);
                      showToast('Loyalty rules saved');
                      onDataUpdated();
                    } else {
                      showToast(d.error ?? 'Failed to save loyalty rules');
                    }
                  }}
                  className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4"
                >
                  <h3 className="font-bold text-base">Configurable Loyalty Rules</h3>
                  <div className="max-w-xs">
                    <label className="block text-xs font-semibold mb-1">
                      Meals Required for Free Meal
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={settings.loyaltyMealsRequired}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          loyaltyMealsRequired: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={settings.allowStackedDiscounts}
                      onChange={(e) =>
                        setSettings({ ...settings, allowStackedDiscounts: e.target.checked })
                      }
                    />
                    <span>Allow stacking multiple discounts on a single order</span>
                  </label>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#30251E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Loyalty Rules
                  </button>
                </form>
              )}
            </div>
          )}

          {/* 8. FEEDBACK MANAGEMENT */}
          {activeTab === 'feedback' && (
            <div className="space-y-3">
              {feedbackList.length === 0 ? (
                <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center text-sm text-slate-500">
                  No customer feedback submitted yet.
                </div>
              ) : (
                feedbackList.map((f) => (
                  <div
                    key={f.id}
                    className="bg-white rounded-xl border border-neutral-200 p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-bold text-sm">{f.customerName}</span>
                        <span className="font-mono text-[#D96500]">
                          Overall {f.overallRating}/5 · Food {f.foodQuality}/5 · Service{' '}
                          {f.serviceQuality}/5 · Ambience {f.ambienceRating}/5
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{f.comment}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {f.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" />
                          <span>Approved</span>
                        </span>
                      ) : (
                        <>
                          <span className="text-xs font-mono uppercase text-slate-500 mr-2">
                            {f.status}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await authFetch(`/api/admin/feedback/${f.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'approved' }),
                              });
                              const d = (await res.json()) as { error?: string };
                              if (!res.ok) {
                                showToast(d.error ?? 'Could not approve feedback');
                              } else {
                                showToast('Feedback approved');
                              }
                              await loadTabData('feedback');
                              onDataUpdated();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        </>
                      )}
                      {f.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await authFetch(`/api/admin/feedback/${f.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'rejected' }),
                            });
                            const d = (await res.json()) as { error?: string };
                            if (!res.ok) {
                              showToast(d.error ?? 'Could not reject feedback');
                            } else {
                              showToast('Feedback rejected');
                            }
                            await loadTabData('feedback');
                            onDataUpdated();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold text-red-600 cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 10. GALLERY MANAGEMENT */}
          {activeTab === 'gallery' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authFetch('/api/admin/gallery', {
                    method: 'POST',
                    body: JSON.stringify({ ...newGallery, isGenuinePhoto: true }),
                  });
                  if (res.ok) {
                    showToast('Photo added to gallery');
                    setNewGallery({
                      title: '',
                      category: 'Signature Biryanis',
                      caption: '',
                      imageUrl: '',
                    });
                    await loadTabData('gallery');
                    onDataUpdated();
                  }
                }}
                className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4"
              >
                <h3 className="font-bold text-base">Upload Restaurant Photograph</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Photo title *"
                    value={newGallery.title}
                    onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                  />
                  <select
                    value={newGallery.category}
                    onChange={(e) => setNewGallery({ ...newGallery, category: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                  >
                    <option>Signature Biryanis</option>
                    <option>Chicken &amp; Starters</option>
                    <option>Seafood Specials</option>
                    <option>Vegetarian Delights</option>
                    <option>Restaurant Interior</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Short caption"
                    value={newGallery.caption}
                    onChange={(e) => setNewGallery({ ...newGallery, caption: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-neutral-200 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select Image File *</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageFileUpload(e, (url) =>
                          setNewGallery((p) => ({ ...p, imageUrl: url }))
                        )
                      }
                    />
                  </label>
                  {newGallery.imageUrl && (
                    <span className="text-xs font-mono text-emerald-700">
                      Ready: {newGallery.imageUrl}
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={!newGallery.imageUrl}
                    className="ml-auto px-5 py-2 rounded-lg bg-[#F57C00] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    Add to Gallery
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {gallery.map((img) => (
                  <div
                    key={img.id}
                    className="bg-white rounded-xl border border-neutral-200 overflow-hidden"
                  >
                    <img
                      src={img.imageUrl}
                      alt={img.title}
                      className="w-full h-44 object-cover"
                    />
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#D96500]">{img.category}</p>
                        <p className="font-bold text-sm truncate">{img.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/gallery/${img.id}`, { method: 'DELETE' });
                          await loadTabData('gallery');
                          onDataUpdated();
                        }}
                        className="p-1.5 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11. WEBSITE SETTINGS & QR CODE */}
          {activeTab === 'settings' && settings && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authFetch('/api/admin/settings', {
                    method: 'PUT',
                    body: JSON.stringify(settings),
                  });
                  const d = (await res.json()) as {
                    settings?: RestaurantSettings;
                    error?: string;
                  };
                  if (res.ok) {
                    if (d.settings) {
                      setSettings(d.settings);
                      setOrdersWhatsappEnabled(d.settings.whatsappNotificationsEnabled);
                    }
                    showToast('Settings saved & WhatsApp details updated across website');
                    onDataUpdated();
                  } else {
                    showToast(d.error ?? 'Failed to save website settings');
                  }
                }}
                className="bg-white rounded-xl border border-neutral-200 p-6 space-y-5"
              >
                <h3 className="font-bold text-base">Restaurant Information &amp; Operating Hours</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Restaurant Name</label>
                    <input
                      type="text"
                      value={settings.restaurantName}
                      onChange={(e) => setSettings({ ...settings, restaurantName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Tagline</label>
                    <input
                      type="text"
                      value={settings.tagline}
                      onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Display Phone</label>
                    <input
                      type="text"
                      value={settings.phone}
                      onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Opening Time (IST)</label>
                      <input
                        type="time"
                        value={settings.openTimeIst}
                        onChange={(e) => setSettings({ ...settings, openTimeIst: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Closing Time (IST)</label>
                      <input
                        type="time"
                        value={settings.closeTimeIst}
                        onChange={(e) => setSettings({ ...settings, closeTimeIst: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* WhatsApp Notifications & Linked Number Control */}
                <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <MessageCircle className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">
                          WhatsApp Notifications &amp; Linked Number
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Control WhatsApp ordering buttons, the floating chat button, and WhatsApp contact links across the entire website.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.whatsappNotificationsEnabled}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          whatsappNotificationsEnabled: !settings.whatsappNotificationsEnabled,
                        })
                      }
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 self-start sm:self-center cursor-pointer ${
                        settings.whatsappNotificationsEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-300 text-slate-800'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          settings.whatsappNotificationsEnabled ? 'bg-white' : 'bg-slate-600'
                        }`}
                      />
                      <span>
                        {settings.whatsappNotificationsEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-7">
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Linked WhatsApp Mobile Number
                      </label>
                      <input
                        type="tel"
                        value={settings.whatsappNumber}
                        onChange={(e) =>
                          setSettings({ ...settings, whatsappNumber: e.target.value })
                        }
                        placeholder="e.g. 9876543210 or 919876543210"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="sm:col-span-5 flex flex-wrap sm:justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const formatted = formatWhatsappDisplay(settings.whatsappNumber);
                          if (formatted) {
                            setSettings({ ...settings, phone: formatted });
                            showToast('Copied to Display Phone — click Save to apply');
                          }
                        }}
                        className="px-3 py-2 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        Copy to Display Phone
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {normalizeWhatsappNumber(settings.whatsappNumber).length >= 10 ? (
                      <>
                        <span>
                          Display preview:{' '}
                          <strong className="font-mono text-slate-900">
                            {formatWhatsappDisplay(settings.whatsappNumber)}
                          </strong>
                        </span>
                        <span>
                          Link:{' '}
                          <strong className="font-mono text-emerald-700">
                            wa.me/{normalizeWhatsappNumber(settings.whatsappNumber)}
                          </strong>
                        </span>
                      </>
                    ) : (
                      <span className="text-red-700 font-medium">
                        Enter a valid 10-digit Indian mobile number (or include country code).
                      </span>
                    )}
                    <span className="w-full text-[11px] text-slate-500">
                      Saving automatically updates WhatsApp contact &amp; ordering links everywhere on desktop and mobile.
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Full Address</label>
                  <input
                    type="text"
                    value={settings.address}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Promotional Banner (Optional slim top announcement)
                  </label>
                  <input
                    type="text"
                    value={settings.promotionalBanner}
                    onChange={(e) => setSettings({ ...settings, promotionalBanner: e.target.value })}
                    placeholder="e.g. Weekend Ulavacharu Biryani Family Pack Available!"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-neutral-200 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.isTemporarilyClosed}
                      onChange={(e) =>
                        setSettings({ ...settings, isTemporarilyClosed: e.target.checked })
                      }
                    />
                    <span>Temporary Holiday Closure (shows Closed status &amp; pauses pickup orders)</span>
                  </label>
                  {settings.isTemporarilyClosed && (
                    <input
                      type="text"
                      value={settings.closureNote}
                      onChange={(e) => setSettings({ ...settings, closureNote: e.target.value })}
                      placeholder="Closure reason / reopen note"
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#F57C00] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Website Settings
                </button>
              </form>

              {/* Printable QR Menu Generator */}
              <QrMenuPanel settings={settings} />

              {/* Authorized Admin Access */}
              <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#F57C00]" />
                  <h3 className="font-bold text-base">Authorized Admin Google Accounts</h3>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/admins', {
                      method: 'POST',
                      body: JSON.stringify({ email: newAdminEmail }),
                    });
                    if (res.ok) {
                      setNewAdminEmail('');
                      showToast('Admin email added');
                      await loadTabData('settings');
                    }
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="manager@gmail.com"
                    className="px-3 py-2 rounded-lg border border-neutral-200 text-sm w-64"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#30251E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add Admin
                  </button>
                </form>

                <div className="divide-y divide-neutral-100 text-xs">
                  {adminList.map((adm) => (
                    <div key={adm.id} className="py-2 flex items-center justify-between">
                      <span>
                        <strong>{adm.email}</strong> ({adm.role})
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await authFetch(`/api/admin/admins/${adm.id}`, {
                            method: 'DELETE',
                          });
                          if (res.ok) {
                            await loadTabData('settings');
                          } else {
                            const d = await res.json();
                            showToast(d.error ?? 'Cannot remove');
                          }
                        }}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
