import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull().default('Restaurant Owner'),
  role: text('role').notNull().default('owner'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const restaurantSettings = pgTable('restaurant_settings', {
  id: serial('id').primaryKey(),
  restaurantName: text('restaurant_name').notNull().default('Guma Gumalu Authentic Restaurant'),
  tagline: text('tagline').notNull().default('Authentic Flavours. Memorable Moments.'),
  address: text('address')
    .notNull()
    .default(
      'Narayana Engineering College, Balaram Nagar, Muthukur Road, Harinathpuram, Nellore, Andhra Pradesh – 524003, India.'
    ),
  phone: text('phone').notNull().default('+91 83280 99329'),
  whatsappNumber: text('whatsapp_number').notNull().default('918328099329'),
  whatsappNotificationsEnabled: boolean('whatsapp_notifications_enabled').notNull().default(true),
  openTimeIst: text('open_time_ist').notNull().default('11:30'),
  closeTimeIst: text('close_time_ist').notNull().default('23:00'),
  isTemporarilyClosed: boolean('is_temporarily_closed').notNull().default(false),
  closureNote: text('closure_note').notNull().default(''),
  googleRatingText: text('google_rating_text').notNull().default('4.5'),
  googleReviewUrl: text('google_review_url')
    .notNull()
    .default(
      'https://www.google.com/maps/place/Guma+Gumalu+Authentic+Restaurant/@14.4345737,79.9946279,17z'
    ),
  promotionalBanner: text('promotional_banner').notNull().default(''),
  loyaltyMealsRequired: integer('loyalty_meals_required').notNull().default(10),
  birthdayDiscountPercent: integer('birthday_discount_percent').notNull().default(15),
  birthdayValidityDays: integer('birthday_validity_days').notNull().default(7),
  allowStackedDiscounts: boolean('allow_stacked_discounts').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const menuCategories = pgTable('menu_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const menuItems = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id')
    .references(() => menuCategories.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  priceInr: integer('price_inr').notNull().default(0),
  isVeg: boolean('is_veg').notNull().default(false),
  isBestseller: boolean('is_bestseller').notNull().default(false),
  isChefSpecial: boolean('is_chef_special').notNull().default(false),
  isAvailable: boolean('is_available').notNull().default(true),
  isPricePending: boolean('is_price_pending').notNull().default(false),
  imageUrl: text('image_url').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const todaysSpecials = pgTable('todays_specials', {
  id: serial('id').primaryKey(),
  dishName: text('dish_name').notNull(),
  description: text('description').notNull(),
  regularPriceInr: integer('regular_price_inr').notNull(),
  specialPriceInr: integer('special_price_inr').notNull(),
  offerLabel: text('offer_label').notNull().default("Chef's Freshly Prepared Pick"),
  imageUrl: text('image_url').notNull().default(''),
  isAvailable: boolean('is_available').notNull().default(true),
  isPublished: boolean('is_published').notNull().default(true),
  startsAt: text('starts_at').notNull().default(''),
  endsAt: text('ends_at').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const galleryImages = pgTable('gallery_images', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('Signature Dishes'),
  caption: text('caption').notNull().default(''),
  imageUrl: text('image_url').notNull(),
  isGenuinePhoto: boolean('is_genuine_photo').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(), // Normalized 10-digit Indian mobile
  birthday: text('birthday').notNull().default(''), // YYYY-MM-DD
  whatsappConsent: boolean('whatsapp_consent').notNull().default(false),
  optedOut: boolean('opted_out').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const customerLeads = pgTable('customer_leads', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  birthday: text('birthday').notNull().default(''),
  whatsappConsent: boolean('whatsapp_consent').notNull().default(false),
  source: text('source').notNull().default('website_popup'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  customerId: integer('customer_id').references(() => customers.id),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  pickupDate: text('pickup_date').notNull(), // YYYY-MM-DD
  pickupTime: text('pickup_time').notNull(), // HH:mm
  specialInstructions: text('special_instructions').notNull().default(''),
  channel: text('channel').notNull().default('pickup_preorder'), // pickup_preorder | whatsapp
  status: text('status').notNull().default('pending'), // pending | accepted | preparing | ready | completed | rejected | cancelled
  subtotalInr: integer('subtotal_inr').notNull().default(0),
  discountInr: integer('discount_inr').notNull().default(0),
  totalInr: integer('total_inr').notNull().default(0),
  loyaltyAwarded: boolean('loyalty_awarded').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  menuItemId: integer('menu_item_id').references(() => menuItems.id),
  itemName: text('item_name').notNull(),
  unitPriceInr: integer('unit_price_inr').notNull(),
  quantity: integer('quantity').notNull(),
  lineTotalInr: integer('line_total_inr').notNull(),
});

export const loyaltyAccounts = pgTable('loyalty_accounts', {
  id: serial('id').primaryKey(),
  customerId: integer('customer_id')
    .references(() => customers.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  pointsBalance: integer('points_balance').notNull().default(0),
  completedMealsCount: integer('completed_meals_count').notNull().default(0),
  freeMealsRedeemed: integer('free_meals_redeemed').notNull().default(0),
  birthdayRedeemedYear: integer('birthday_redeemed_year').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const loyaltyTransactions = pgTable('loyalty_transactions', {
  id: serial('id').primaryKey(),
  accountId: integer('account_id')
    .references(() => loyaltyAccounts.id, { onDelete: 'cascade' })
    .notNull(),
  orderId: integer('order_id').references(() => orders.id),
  type: text('type').notNull(), // earn | redeem_free_meal | redeem_birthday | adjust
  pointsDelta: integer('points_delta').notNull(),
  note: text('note').notNull().default(''),
  uniqueOrderKey: text('unique_order_key').unique(), // Prevents duplicate points per order
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const rewards = pgTable('rewards', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  pointsCost: integer('points_cost').notNull().default(10),
  rewardType: text('reward_type').notNull().default('free_meal'), // free_meal | birthday_discount
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customerFeedback = pgTable('customer_feedback', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull().default(''),
  overallRating: integer('overall_rating').notNull(),
  foodQuality: integer('food_quality').notNull(),
  serviceQuality: integer('service_quality').notNull(),
  ambienceRating: integer('ambience_rating').notNull(),
  comment: text('comment').notNull(),
  status: text('status').notNull().default('pending'), // pending | approved | rejected
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const whatsappCampaigns = pgTable('whatsapp_campaigns', {
  id: serial('id').primaryKey(),
  festivalName: text('festival_name').notNull(),
  templateName: text('template_name').notNull().default('festival_greeting_offer'),
  messageBody: text('message_body').notNull(),
  discountOffer: text('discount_offer').notNull().default(''),
  scheduledFor: text('scheduled_for').notNull().default(''), // ISO datetime or empty for immediate
  status: text('status').notNull().default('draft'), // draft | scheduled | sent | partial | failed | needs_api_config
  recipientCount: integer('recipient_count').notNull().default(0),
  sentCount: integer('sent_count').notNull().default(0),
  failedCount: integer('failed_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  sentAt: timestamp('sent_at'),
});

export const campaignDeliveries = pgTable('campaign_deliveries', {
  id: serial('id').primaryKey(),
  campaignId: integer('campaign_id')
    .references(() => whatsappCampaigns.id, { onDelete: 'cascade' })
    .notNull(),
  customerId: integer('customer_id')
    .references(() => customers.id, { onDelete: 'cascade' })
    .notNull(),
  phone: text('phone').notNull(),
  status: text('status').notNull().default('queued'), // queued | sent | failed | skipped_opted_out
  providerMessageId: text('provider_message_id').notNull().default(''),
  errorDetail: text('error_detail').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const menuCategoriesRelations = relations(menuCategories, ({ many }) => ({
  items: many(menuItems),
}));

export const menuItemsRelations = relations(menuItems, ({ one }) => ({
  category: one(menuCategories, {
    fields: [menuItems.categoryId],
    references: [menuCategories.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  menuItem: one(menuItems, {
    fields: [orderItems.menuItemId],
    references: [menuItems.id],
  }),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  loyaltyAccount: one(loyaltyAccounts, {
    fields: [customers.id],
    references: [loyaltyAccounts.customerId],
  }),
  orders: many(orders),
}));

export const loyaltyAccountsRelations = relations(loyaltyAccounts, ({ one, many }) => ({
  customer: one(customers, {
    fields: [loyaltyAccounts.customerId],
    references: [customers.id],
  }),
  transactions: many(loyaltyTransactions),
}));
