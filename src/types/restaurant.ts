export interface RestaurantSettings {
  id: number;
  restaurantName: string;
  tagline: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  whatsappNotificationsEnabled: boolean;
  openTimeIst: string;
  closeTimeIst: string;
  isTemporarilyClosed: boolean;
  closureNote: string;
  googleRatingText: string;
  googleReviewUrl: string;
  promotionalBanner: string;
  loyaltyMealsRequired: number;
  allowStackedDiscounts: boolean;
}

export interface IstStatus {
  isOpen: boolean;
  currentTimeIst: string;
  currentDateIst: string;
  statusLabel: string;
  nextNote: string;
}

export interface MenuCategory {
  id: number;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  priceInr: number;
  isVeg: boolean;
  isBestseller: boolean;
  isChefSpecial: boolean;
  isAvailable: boolean;
  isPricePending: boolean;
  imageUrl: string;
  sortOrder: number;
}

export interface TodaysSpecial {
  id: number;
  dishName: string;
  description: string;
  regularPriceInr: number;
  specialPriceInr: number;
  offerLabel: string;
  imageUrl: string;
  isAvailable: boolean;
  isPublished: boolean;
  startsAt: string;
  endsAt: string;
}

export interface GalleryImage {
  id: number;
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
  isGenuinePhoto: boolean;
  sortOrder: number;
}

export interface CustomerReview {
  id: number;
  customerName: string;
  customerPhone?: string;
  overallRating: number;
  foodQuality: number;
  serviceQuality: number;
  ambienceRating: number;
  comment: string;
  status: string;
  createdAt: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface LoyaltyStatusResponse {
  found: boolean;
  customer?: {
    id: number;
    name: string;
    phone: string;
    birthday: string;
    whatsappConsent: boolean;
    optedOut: boolean;
  };
  siblings?: Array<{
    id: number;
    name: string;
    birthday: string;
  }>;
  account?: {
    id: number;
    pointsBalance: number;
    completedMealsCount: number;
    freeMealsRedeemed: number;
    birthdayRedeemedYear: number;
  };
  rules?: {
    mealsRequired: number;
    mealsCompletedInCycle: number;
    mealsRemaining: number;
    freeMealsAvailable: number;
  };
  transactions?: Array<{
    id: number;
    type: string;
    pointsDelta: number;
    note: string;
    createdAt: string;
  }>;
  orders?: Array<{
    id: number;
    referenceCode: string;
    pickupDate: string;
    pickupTime: string;
    status: string;
    subtotalInr: number;
    discountInr: number;
    totalInr: number;
    createdAt: string;
  }>;
}

export interface OrderRecord {
  id: number;
  referenceCode: string;
  customerId: number | null;
  customerName: string;
  customerPhone: string;
  pickupDate: string;
  pickupTime: string;
  specialInstructions: string;
  channel: string;
  status: string;
  subtotalInr: number;
  discountInr: number;
  totalInr: number;
  loyaltyAwarded: boolean;
  createdAt: string;
  items: Array<{
    id: number;
    menuItemId: number | null;
    itemName: string;
    unitPriceInr: number;
    quantity: number;
    lineTotalInr: number;
  }>;
}
