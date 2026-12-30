import express from 'express';
import * as dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  adminUsers,
  customerFeedback,
  customers,
  galleryImages,
  loyaltyAccounts,
  loyaltyTransactions,
  menuCategories,
  menuItems,
  orderItems,
  orders,
  restaurantSettings,
  todaysSpecials,
} from './src/db/schema.ts';
import { ensureDatabaseSeeded } from './src/db/seed.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  computeIstStatus,
  getIstNowParts,
  normalizeIndianPhone,
  normalizeWhatsappNumber,
  validatePickupDateTime,
} from './src/lib/validation.ts';

dotenv.config();

const app = express();
const PORT = 3000;
const uploadsDir = path.resolve(process.cwd(), 'uploads');

app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadsDir));

let hasSeeded = false;
async function ensureSeededMiddleware(
  _req: express.Request,
  _res: express.Response,
  next: express.NextFunction
) {
  if (!hasSeeded) {
    await ensureDatabaseSeeded();
    hasSeeded = true;
  }
  next();
}

app.use('/api', ensureSeededMiddleware);

async function getSettingsRow() {
  const rows = await db.select().from(restaurantSettings).limit(1);
  if (rows.length > 0) return rows[0];
  const [created] = await db.insert(restaurantSettings).values({}).returning();
  return created;
}

async function upsertCustomerAndLoyalty(params: {
  name: string;
  phone: string;
  birthday?: string;
  whatsappConsent?: boolean;
}) {
  const cleanName = params.name.trim();
  const normalizedName = cleanName.toLowerCase();

  const existingByPhone = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, params.phone))
    .orderBy(asc(customers.id));

  const matched = existingByPhone.find(
    (c) => c.name.trim().toLowerCase() === normalizedName
  );

  let customer: typeof customers.$inferSelect;
  if (matched) {
    const [updated] = await db
      .update(customers)
      .set({
        name: cleanName,
        ...(params.birthday ? { birthday: params.birthday } : {}),
        ...(params.whatsappConsent !== undefined
          ? { whatsappConsent: Boolean(params.whatsappConsent), optedOut: false }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(customers.id, matched.id))
      .returning();
    customer = updated;
  } else {
    const [inserted] = await db
      .insert(customers)
      .values({
        name: cleanName,
        phone: params.phone,
        birthday: params.birthday ?? '',
        whatsappConsent: Boolean(params.whatsappConsent),
        optedOut: false,
        updatedAt: new Date(),
      })
      .returning();
    customer = inserted;
  }

  const existingLoyalty = await db
    .select()
    .from(loyaltyAccounts)
    .where(eq(loyaltyAccounts.customerId, customer.id))
    .limit(1);

  if (existingLoyalty.length > 0) {
    return { customer, account: existingLoyalty[0] };
  }

  const [account] = await db
    .insert(loyaltyAccounts)
    .values({
      customerId: customer.id,
      pointsBalance: 0,
      completedMealsCount: 0,
      freeMealsRedeemed: 0,
      birthdayRedeemedYear: 0,
    })
    .returning();

  return { customer, account };
}

function isSpecialCurrentlyActive(s: typeof todaysSpecials.$inferSelect, todayIst: string): boolean {
  if (!s.isPublished) return false;
  if (s.startsAt && todayIst < s.startsAt) return false;
  if (s.endsAt && todayIst > s.endsAt) return false;
  return true;
}

// ======================= PUBLIC API ROUTES =======================

app.get('/api/bootstrap', async (_req, res) => {
  try {
    const settings = await getSettingsRow();
    const istStatus = computeIstStatus(settings);

    const categories = await db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.isActive, true))
      .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id));

    const items = await db
      .select()
      .from(menuItems)
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.id));

    const specials = await db
      .select()
      .from(todaysSpecials)
      .orderBy(desc(todaysSpecials.updatedAt), desc(todaysSpecials.id));

    const activeSpecial =
      specials.find((s) => isSpecialCurrentlyActive(s, istStatus.currentDateIst)) ?? null;

    const gallery = await db
      .select()
      .from(galleryImages)
      .orderBy(asc(galleryImages.sortOrder), desc(galleryImages.id));

    const reviews = await db
      .select({
        id: customerFeedback.id,
        customerName: customerFeedback.customerName,
        overallRating: customerFeedback.overallRating,
        foodQuality: customerFeedback.foodQuality,
        serviceQuality: customerFeedback.serviceQuality,
        ambienceRating: customerFeedback.ambienceRating,
        comment: customerFeedback.comment,
        status: customerFeedback.status,
        createdAt: customerFeedback.createdAt,
      })
      .from(customerFeedback)
      .where(eq(customerFeedback.status, 'approved'))
      .orderBy(desc(customerFeedback.createdAt));

    res.json({
      settings,
      istStatus,
      categories,
      items,
      todaysSpecial: activeSpecial,
      gallery,
      reviews,
    });
  } catch (error) {
    console.error('Bootstrap fetch error:', error);
    res.status(500).json({ error: 'Unable to load restaurant data right now.' });
  }
});

app.post('/api/leads', async (req, res) => {
  try {
    const { name, phone, birthday, whatsappConsent } = req.body as {
      name?: string;
      phone?: string;
      birthday?: string;
      whatsappConsent?: boolean;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }

    const normalizedPhone = normalizeIndianPhone(phone ?? '');
    if (!normalizedPhone) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    const existing = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, normalizedPhone));
    const alreadyExists = existing.some(
      (c) => c.name.trim().toLowerCase() === name.trim().toLowerCase()
    );

    await upsertCustomerAndLoyalty({
      name: name.trim(),
      phone: normalizedPhone,
      birthday: birthday ?? '',
      whatsappConsent: Boolean(whatsappConsent),
    });

    res.status(alreadyExists ? 200 : 201).json({
      success: true,
      alreadyExists,
      message: alreadyExists
        ? 'Your details and special offers preference have been updated.'
        : 'Welcome to Guma Gumalu! Your special offer details are saved.',
    });
  } catch (error) {
    console.error('Customer offers save error:', error);
    res.status(500).json({ error: 'Failed to save your details. Please try again.' });
  }
});

app.post('/api/customers/capture', async (req, res) => {
  try {
    const { name, phone, birthday, whatsappConsent } = req.body as {
      name?: string;
      phone?: string;
      birthday?: string;
      whatsappConsent?: boolean;
    };
    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter customer name.' });
      return;
    }
    const normalizedPhone = normalizeIndianPhone(phone ?? '');
    if (!normalizedPhone) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }
    const { customer } = await upsertCustomerAndLoyalty({
      name: name.trim(),
      phone: normalizedPhone,
      birthday: birthday ?? '',
      whatsappConsent,
    });
    res.status(201).json({ success: true, customer });
  } catch (error) {
    console.error('Customer capture error:', error);
    res.status(500).json({ error: 'Unable to save customer.' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      pickupDate,
      pickupTime,
      specialInstructions,
      channel,
      orderType,
      deliveryAddress,
      items,
    } = req.body as {
      customerName?: string;
      customerPhone?: string;
      pickupDate?: string;
      pickupTime?: string;
      specialInstructions?: string;
      channel?: 'pickup_preorder' | 'whatsapp';
      orderType?: 'pickup' | 'delivery';
      deliveryAddress?: string;
      items?: Array<{ menuItemId: number; quantity: number }>;
    };

    if (!customerName || customerName.trim().length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }

    const normalizedPhone = normalizeIndianPhone(customerPhone ?? '');
    if (!normalizedPhone) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const settings = await getSettingsRow();
    const isWhatsappOrder = channel === 'whatsapp';
    const resolvedOrderType: 'pickup' | 'delivery' =
      isWhatsappOrder && orderType === 'delivery' ? 'delivery' : 'pickup';
    const cleanDeliveryAddress = (deliveryAddress ?? '').trim();
    if (resolvedOrderType === 'delivery' && cleanDeliveryAddress.length < 5) {
      res.status(400).json({ error: 'Please enter a delivery address.' });
      return;
    }

    const istNow = getIstNowParts();
    const resolvedPickupDate =
      pickupDate && /^\d{4}-\d{2}-\d{2}$/.test(pickupDate)
        ? pickupDate
        : istNow.dateStr;
    const resolvedPickupTime =
      pickupTime && /^\d{2}:\d{2}$/.test(pickupTime)
        ? pickupTime
        : istNow.timeStr;

    if (!isWhatsappOrder) {
      const slotCheck = validatePickupDateTime(pickupDate ?? '', pickupTime ?? '', settings);
      if (!slotCheck.valid) {
        res.status(400).json({ error: slotCheck.error });
        return;
      }
    }

    const positiveIds = items.map((i) => i.menuItemId).filter((id) => id > 0);
    const negativeIds = items.map((i) => i.menuItemId).filter((id) => id < 0);

    const dbItems =
      positiveIds.length > 0
        ? await db.select().from(menuItems).where(inArray(menuItems.id, positiveIds))
        : [];
    const dbSpecials =
      negativeIds.length > 0
        ? await db
            .select()
            .from(todaysSpecials)
            .where(inArray(todaysSpecials.id, negativeIds.map((id) => Math.abs(id))))
        : [];

    const itemMap = new Map(dbItems.map((m) => [m.id, m]));
    const specialMap = new Map(dbSpecials.map((s) => [s.id, s]));
    let subtotalInr = 0;
    const verifiedOrderItems: Array<{
      menuItemId: number | null;
      itemName: string;
      unitPriceInr: number;
      quantity: number;
      lineTotalInr: number;
    }> = [];

    for (const line of items) {
      const qty = Math.max(1, Math.min(50, Math.floor(Number(line.quantity) || 0)));
      if (line.menuItemId < 0) {
        const special = specialMap.get(Math.abs(line.menuItemId));
        if (!special || !special.isAvailable || !special.isPublished || special.specialPriceInr <= 0) {
          res.status(400).json({ error: 'Selected Today’s Special is currently unavailable.' });
          return;
        }
        const lineTotal = special.specialPriceInr * qty;
        subtotalInr += lineTotal;
        verifiedOrderItems.push({
          menuItemId: null,
          itemName: special.dishName,
          unitPriceInr: special.specialPriceInr,
          quantity: qty,
          lineTotalInr: lineTotal,
        });
        continue;
      }

      const dbItem = itemMap.get(line.menuItemId);
      if (!dbItem) {
        res.status(400).json({ error: 'One or more selected menu items could not be found.' });
        return;
      }
      if (!dbItem.isAvailable || dbItem.isPricePending || dbItem.priceInr <= 0) {
        res.status(400).json({
          error: `"${dbItem.name}" is currently unavailable or awaiting price confirmation.`,
        });
        return;
      }
      const lineTotal = dbItem.priceInr * qty;
      subtotalInr += lineTotal;
      verifiedOrderItems.push({
        menuItemId: dbItem.id,
        itemName: dbItem.name,
        unitPriceInr: dbItem.priceInr,
        quantity: qty,
        lineTotalInr: lineTotal,
      });
    }

    const { customer } = await upsertCustomerAndLoyalty({
      name: customerName.trim(),
      phone: normalizedPhone,
    });

    const discountInr = 0;
    const totalInr = subtotalInr;

    const dateTag = resolvedPickupDate.replace(/-/g, '');
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const referenceCode = `GG-${dateTag}-${suffix}`;

    const cleanInstructions = (specialInstructions ?? '').trim();
    const savedInstructions =
      resolvedOrderType === 'delivery'
        ? `[DELIVERY] Address: ${cleanDeliveryAddress}${cleanInstructions ? ` | ${cleanInstructions}` : ''}`
        : cleanInstructions;

    const [createdOrder] = await db
      .insert(orders)
      .values({
        referenceCode,
        customerId: customer.id,
        customerName: customerName.trim(),
        customerPhone: normalizedPhone,
        pickupDate: resolvedPickupDate,
        pickupTime: resolvedPickupTime,
        specialInstructions: savedInstructions,
        channel: isWhatsappOrder ? 'whatsapp' : 'pickup_preorder',
        status: 'pending',
        subtotalInr,
        discountInr,
        totalInr,
        loyaltyAwarded: false,
      })
      .returning();

    await db.insert(orderItems).values(
      verifiedOrderItems.map((line) => ({
        orderId: createdOrder.id,
        ...line,
      }))
    );

    res.status(201).json({
      order: createdOrder,
      orderType: resolvedOrderType,
      items: verifiedOrderItems,
      message: isWhatsappOrder
        ? 'Your WhatsApp order has been saved! Please complete sending the message on WhatsApp.'
        : 'Your pickup pre-order has been submitted! Please note that your order is confirmed only after restaurant acceptance.',
    });
  } catch (error) {
    console.error('Order submission error:', error);
    res.status(500).json({ error: 'Unable to submit order right now. Please try again.' });
  }
});

app.get('/api/loyalty/:phone', async (req, res) => {
  try {
    const normalized = normalizeIndianPhone(req.params.phone ?? '');
    if (!normalized) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    const settings = await getSettingsRow();
    const matchedCustomers = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, normalized))
      .orderBy(desc(customers.updatedAt), desc(customers.id));

    if (matchedCustomers.length === 0) {
      res.json({ found: false });
      return;
    }

    const requestedCustomerId = req.query.customerId ? Number(req.query.customerId) : undefined;
    const requestedName =
      typeof req.query.name === 'string' ? req.query.name.trim().toLowerCase() : undefined;

    const customer =
      (requestedCustomerId
        ? matchedCustomers.find((c) => c.id === requestedCustomerId)
        : undefined) ??
      (requestedName
        ? matchedCustomers.find((c) => c.name.trim().toLowerCase() === requestedName)
        : undefined) ??
      matchedCustomers[0];

    const existingAccounts = await db
      .select()
      .from(loyaltyAccounts)
      .where(eq(loyaltyAccounts.customerId, customer.id))
      .limit(1);

    const account =
      existingAccounts[0] ??
      (
        await db
          .insert(loyaltyAccounts)
          .values({
            customerId: customer.id,
            pointsBalance: 0,
            completedMealsCount: 0,
            freeMealsRedeemed: 0,
            birthdayRedeemedYear: 0,
          })
          .returning()
      )[0];

    const mealsRequired = Math.max(1, settings.loyaltyMealsRequired);
    const pointsBalance = account.pointsBalance;
    const freeMealsAvailable = Math.floor(pointsBalance / mealsRequired);
    const mealsCompletedInCycle = pointsBalance % mealsRequired;
    const mealsRemaining =
      freeMealsAvailable > 0 ? 0 : mealsRequired - mealsCompletedInCycle;

    const transactions = await db
      .select()
      .from(loyaltyTransactions)
      .where(eq(loyaltyTransactions.accountId, account.id))
      .orderBy(desc(loyaltyTransactions.createdAt))
      .limit(20);

    const recentOrders = await db
      .select({
        id: orders.id,
        referenceCode: orders.referenceCode,
        pickupDate: orders.pickupDate,
        pickupTime: orders.pickupTime,
        status: orders.status,
        subtotalInr: orders.subtotalInr,
        discountInr: orders.discountInr,
        totalInr: orders.totalInr,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(eq(orders.customerId, customer.id))
      .orderBy(desc(orders.createdAt))
      .limit(10);

    res.json({
      found: true,
      customer,
      siblings: matchedCustomers.map((c) => ({
        id: c.id,
        name: c.name,
        birthday: c.birthday,
      })),
      account,
      rules: {
        mealsRequired,
        mealsCompletedInCycle,
        mealsRemaining,
        freeMealsAvailable,
      },
      transactions,
      orders: recentOrders,
    });
  } catch (error) {
    console.error('Loyalty lookup error:', error);
    res.status(500).json({ error: 'Failed to look up loyalty rewards.' });
  }
});

app.post('/api/loyalty/register', async (req, res) => {
  try {
    const { name, phone, birthday, whatsappConsent } = req.body as {
      name?: string;
      phone?: string;
      birthday?: string;
      whatsappConsent?: boolean;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }

    const normalized = normalizeIndianPhone(phone ?? '');
    if (!normalized) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    await upsertCustomerAndLoyalty({
      name: name.trim(),
      phone: normalized,
      birthday: birthday ?? '',
      whatsappConsent: Boolean(whatsappConsent),
    });

    res.status(201).json({
      success: true,
      phone: normalized,
      message: 'Registered for Guma Gumalu Foodie Rewards!',
    });
  } catch (error) {
    console.error('Loyalty registration error:', error);
    res.status(500).json({ error: 'Failed to register for loyalty rewards.' });
  }
});

app.post('/api/loyalty/opt-out', async (req, res) => {
  try {
    const normalized = normalizeIndianPhone(String((req.body as { phone?: string })?.phone ?? ''));
    if (!normalized) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    await db
      .update(customers)
      .set({ optedOut: true, whatsappConsent: false, updatedAt: new Date() })
      .where(eq(customers.phone, normalized));

    res.json({ success: true, message: 'You have been opted out of WhatsApp promotional messages.' });
  } catch (error) {
    console.error('Opt-out error:', error);
    res.status(500).json({ error: 'Unable to process opt-out request.' });
  }
});

app.post('/api/feedback', async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      overallRating,
      foodQuality,
      serviceQuality,
      ambienceRating,
      comment,
    } = req.body as {
      customerName?: string;
      customerPhone?: string;
      overallRating?: number;
      foodQuality?: number;
      serviceQuality?: number;
      ambienceRating?: number;
      comment?: string;
    };

    if (!customerName || customerName.trim().length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!comment || comment.trim().length < 5) {
      res.status(400).json({ error: 'Please share a brief review of your experience.' });
      return;
    }

    const clampStar = (n: number | undefined) => Math.max(1, Math.min(5, Math.round(Number(n) || 5)));
    let cleanPhone = '';
    if (customerPhone && customerPhone.trim()) {
      const normalized = normalizeIndianPhone(customerPhone);
      if (!normalized) {
        res.status(400).json({ error: 'Please provide a valid 10-digit Indian mobile number or leave it blank.' });
        return;
      }
      cleanPhone = normalized;
    }

    await db.insert(customerFeedback).values({
      customerName: customerName.trim(),
      customerPhone: cleanPhone,
      overallRating: clampStar(overallRating),
      foodQuality: clampStar(foodQuality),
      serviceQuality: clampStar(serviceQuality),
      ambienceRating: clampStar(ambienceRating),
      comment: comment.trim(),
      status: 'pending',
    });

    if (cleanPhone) {
      await upsertCustomerAndLoyalty({
        name: customerName.trim(),
        phone: cleanPhone,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback! Your review has been sent to our management team.',
    });
  } catch (error) {
    console.error('Feedback submit error:', error);
    res.status(500).json({ error: 'Unable to submit feedback right now.' });
  }
});

// ======================= ADMIN AUTHENTICATED ROUTES =======================

app.get('/api/admin/me', requireAuth, requireAdmin, (req: AuthRequest, res) => {
  res.json({ admin: req.adminRecord });
});

app.post('/api/admin/upload', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { dataUrl, fileName } = req.body as { dataUrl?: string; fileName?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Image data is required.' });
      return;
    }

    const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }

    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.byteLength > 6 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 6 MB.' });
      return;
    }

    const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
    const safeBase = (fileName ?? 'photo')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 32);
    const outName = `${safeBase || 'photo'}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${ext}`;

    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, outName), buffer);

    res.status(201).json({ url: `/uploads/${outName}` });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Image upload failed.' });
  }
});

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [allCustomers, allOrders, allFeedback, allAccounts] = await Promise.all([
      db.select().from(customers),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(customerFeedback).orderBy(desc(customerFeedback.createdAt)),
      db.select().from(loyaltyAccounts),
    ]);

    const pendingOrders = allOrders.filter((o) => o.status === 'pending' || o.status === 'accepted' || o.status === 'preparing' || o.status === 'ready');
    const completedOrders = allOrders.filter((o) => o.status === 'completed');
    const avgRating =
      allFeedback.length > 0
        ? Number(
            (
              allFeedback.reduce((sum, f) => sum + f.overallRating, 0) / allFeedback.length
            ).toFixed(2)
          )
        : 0;

    res.json({
      stats: {
        totalCustomers: allCustomers.length,
        totalOrders: allOrders.length,
        pendingOrders: pendingOrders.length,
        completedOrders: completedOrders.length,
        loyaltyMembers: allAccounts.length,
        totalFeedback: allFeedback.length,
        pendingFeedback: allFeedback.filter((f) => f.status === 'pending').length,
        averageRating: avgRating,
      },
      recentOrders: allOrders.slice(0, 5),
      recentFeedback: allFeedback.slice(0, 5),
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

// --- Menu Management ---
app.get('/api/admin/menu', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const categories = await db
      .select()
      .from(menuCategories)
      .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id));
    const items = await db
      .select()
      .from(menuItems)
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.id));
    res.json({ categories, items });
  } catch (error) {
    console.error('Admin menu load error:', error);
    res.status(500).json({ error: 'Failed to load menu.' });
  }
});

app.post('/api/admin/menu/categories', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, sortOrder } = req.body as { name?: string; sortOrder?: number };
    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const [created] = await db
      .insert(menuCategories)
      .values({
        name: name.trim(),
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        sortOrder: Number(sortOrder) || 20,
        isActive: true,
      })
      .returning();
    res.status(201).json({ category: created });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

app.post('/api/admin/menu/items', requireAuth, requireAdmin, async (req, res) => {
  try {
    const body = req.body as Partial<typeof menuItems.$inferInsert>;
    if (!body.name || !body.categoryId) {
      res.status(400).json({ error: 'Item name and category are required.' });
      return;
    }
    const priceInr = Math.max(0, Math.round(Number(body.priceInr) || 0));
    const [created] = await db
      .insert(menuItems)
      .values({
        categoryId: Number(body.categoryId),
        name: body.name.trim(),
        description: (body.description ?? '').trim(),
        priceInr,
        isVeg: Boolean(body.isVeg),
        isBestseller: Boolean(body.isBestseller),
        isChefSpecial: Boolean(body.isChefSpecial),
        isAvailable: body.isAvailable !== false && priceInr > 0,
        isPricePending: priceInr <= 0 ? true : Boolean(body.isPricePending),
        imageUrl: (body.imageUrl ?? '').trim(),
        sortOrder: Number(body.sortOrder) || 99,
      })
      .returning();
    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Create menu item error:', error);
    res.status(500).json({ error: 'Failed to create menu item.' });
  }
});

app.put('/api/admin/menu/items/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = req.body as Partial<typeof menuItems.$inferInsert>;
    const priceInr =
      body.priceInr !== undefined ? Math.max(0, Math.round(Number(body.priceInr) || 0)) : undefined;

    const [updated] = await db
      .update(menuItems)
      .set({
        ...(body.categoryId !== undefined ? { categoryId: Number(body.categoryId) } : {}),
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.description !== undefined ? { description: body.description.trim() } : {}),
        ...(priceInr !== undefined
          ? { priceInr, isPricePending: priceInr <= 0 ? true : Boolean(body.isPricePending ?? false) }
          : {}),
        ...(body.isVeg !== undefined ? { isVeg: Boolean(body.isVeg) } : {}),
        ...(body.isBestseller !== undefined ? { isBestseller: Boolean(body.isBestseller) } : {}),
        ...(body.isChefSpecial !== undefined ? { isChefSpecial: Boolean(body.isChefSpecial) } : {}),
        ...(body.isAvailable !== undefined ? { isAvailable: Boolean(body.isAvailable) } : {}),
        ...(body.isPricePending !== undefined ? { isPricePending: Boolean(body.isPricePending) } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl.trim() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(menuItems.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    res.json({ item: updated });
  } catch (error) {
    console.error('Update menu item error:', error);
    res.status(500).json({ error: 'Failed to update menu item.' });
  }
});

app.delete('/api/admin/menu/items/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(menuItems).where(eq(menuItems.id, id));
    res.json({ success: true });
  } catch (error) {
    console.error('Delete menu item error:', error);
    res.status(500).json({ error: 'Cannot delete menu item that is referenced by existing orders. Mark it unavailable instead.' });
  }
});

// --- Today's Special ---
app.get('/api/admin/specials', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(todaysSpecials)
      .orderBy(desc(todaysSpecials.updatedAt), desc(todaysSpecials.id));
    res.json({ specials: rows });
  } catch (error) {
    console.error('Specials load error:', error);
    res.status(500).json({ error: 'Failed to load specials.' });
  }
});

app.post('/api/admin/specials', requireAuth, requireAdmin, async (req, res) => {
  try {
    const body = req.body as Partial<typeof todaysSpecials.$inferInsert>;
    if (!body.dishName || !body.description) {
      res.status(400).json({ error: 'Dish name and description are required.' });
      return;
    }
    const [created] = await db
      .insert(todaysSpecials)
      .values({
        dishName: body.dishName.trim(),
        description: body.description.trim(),
        regularPriceInr: Math.max(0, Math.round(Number(body.regularPriceInr) || 0)),
        specialPriceInr: Math.max(0, Math.round(Number(body.specialPriceInr) || 0)),
        offerLabel: (body.offerLabel ?? "Chef's Freshly Prepared Pick").trim(),
        imageUrl: (body.imageUrl ?? '').trim(),
        isAvailable: body.isAvailable !== false,
        isPublished: body.isPublished !== false,
        startsAt: body.startsAt ?? '',
        endsAt: body.endsAt ?? '',
      })
      .returning();
    res.status(201).json({ special: created });
  } catch (error) {
    console.error('Create special error:', error);
    res.status(500).json({ error: 'Failed to create special.' });
  }
});

app.put('/api/admin/specials/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = req.body as Partial<typeof todaysSpecials.$inferInsert>;
    const [updated] = await db
      .update(todaysSpecials)
      .set({
        ...(body.dishName !== undefined ? { dishName: body.dishName.trim() } : {}),
        ...(body.description !== undefined ? { description: body.description.trim() } : {}),
        ...(body.regularPriceInr !== undefined
          ? { regularPriceInr: Math.max(0, Math.round(Number(body.regularPriceInr) || 0)) }
          : {}),
        ...(body.specialPriceInr !== undefined
          ? { specialPriceInr: Math.max(0, Math.round(Number(body.specialPriceInr) || 0)) }
          : {}),
        ...(body.offerLabel !== undefined ? { offerLabel: body.offerLabel.trim() } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl.trim() } : {}),
        ...(body.isAvailable !== undefined ? { isAvailable: Boolean(body.isAvailable) } : {}),
        ...(body.isPublished !== undefined ? { isPublished: Boolean(body.isPublished) } : {}),
        ...(body.startsAt !== undefined ? { startsAt: body.startsAt } : {}),
        ...(body.endsAt !== undefined ? { endsAt: body.endsAt } : {}),
        updatedAt: new Date(),
      })
      .where(eq(todaysSpecials.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Special not found.' });
      return;
    }
    res.json({ special: updated });
  } catch (error) {
    console.error('Update special error:', error);
    res.status(500).json({ error: 'Failed to update special.' });
  }
});

app.delete('/api/admin/specials/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.delete(todaysSpecials).where(eq(todaysSpecials.id, Number(req.params.id)));
    res.json({ success: true });
  } catch (error) {
    console.error('Delete special error:', error);
    res.status(500).json({ error: 'Failed to remove special.' });
  }
});

// --- Orders Management ---
app.get('/api/admin/orders', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const settings = await getSettingsRow();
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const allItems = await db.select().from(orderItems);

    const itemsByOrder = new Map<number, typeof allItems>();
    for (const item of allItems) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    const enrichedOrders = allOrders.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? [],
    }));

    res.json({
      orders: enrichedOrders,
      whatsappNotificationsEnabled: settings.whatsappNotificationsEnabled,
      whatsappNumber: settings.whatsappNumber,
    });
  } catch (error) {
    console.error('Admin orders load error:', error);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

app.patch('/api/admin/orders/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body as { status?: string };
    const allowed = ['pending', 'accepted', 'preparing', 'ready', 'completed', 'rejected', 'cancelled'];
    if (!status || !allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const [existing] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    let loyaltyAwarded = existing.loyaltyAwarded;

    // Loyalty points are awarded explicitly via the "Award Loyalty Point" button
    // on completed orders (POST /api/admin/orders/:id/award-loyalty).

    // Do not keep points on cancelled/rejected orders
    if ((status === 'cancelled' || status === 'rejected') && existing.customerId) {
      const [account] = await db
        .select()
        .from(loyaltyAccounts)
        .where(eq(loyaltyAccounts.customerId, existing.customerId))
        .limit(1);
      if (account && existing.loyaltyAwarded) {
        await db.insert(loyaltyTransactions).values({
          accountId: account.id,
          orderId: existing.id,
          type: 'adjust',
          pointsDelta: -1,
          note: `Reversed point for ${status} order ${existing.referenceCode}`,
        });
        await db
          .update(loyaltyAccounts)
          .set({
            pointsBalance: Math.max(0, account.pointsBalance - 1),
            completedMealsCount: Math.max(0, account.completedMealsCount - 1),
            updatedAt: new Date(),
          })
          .where(eq(loyaltyAccounts.id, account.id));
        loyaltyAwarded = false;
      }
    }

    const [updated] = await db
      .update(orders)
      .set({ status, loyaltyAwarded, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();

    res.json({ order: updated });
  } catch (error) {
    console.error('Order status update error:', error);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

app.post('/api/admin/orders/:id/award-loyalty', requireAuth, requireAdmin, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isFinite(orderId)) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }

    const [existing] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (existing.status !== 'completed') {
      res.status(400).json({ error: 'Only completed orders qualify for a loyalty point.' });
      return;
    }
    if (existing.loyaltyAwarded) {
      res.status(409).json({ error: 'Loyalty point has already been awarded for this order.' });
      return;
    }

    const normalizedPhone = normalizeIndianPhone(existing.customerPhone);
    if (!normalizedPhone) {
      res.status(400).json({ error: 'This order does not have a valid 10-digit mobile number.' });
      return;
    }

    // Resolve the customer profile: prefer linked customerId, else match by mobile number
    // (exact name first, then primary/oldest record sharing the phone), else create one.
    let targetCustomer: typeof customers.$inferSelect | undefined;
    if (existing.customerId != null) {
      const [linked] = await db
        .select()
        .from(customers)
        .where(eq(customers.id, existing.customerId))
        .limit(1);
      if (linked) {
        targetCustomer = linked;
      }
    }

    if (!targetCustomer) {
      const byPhone = await db
        .select()
        .from(customers)
        .where(eq(customers.phone, normalizedPhone))
        .orderBy(asc(customers.id));
      const orderNameNorm = existing.customerName.trim().toLowerCase();
      targetCustomer =
        byPhone.find((c) => c.name.trim().toLowerCase() === orderNameNorm) ?? byPhone[0];
    }

    const resolvedCustomerAndAccount = targetCustomer
      ? await upsertCustomerAndLoyalty({
          name: targetCustomer.name,
          phone: targetCustomer.phone,
        })
      : await upsertCustomerAndLoyalty({
          name: existing.customerName.trim(),
          phone: normalizedPhone,
        });

    const settings = await getSettingsRow();
    const channelLabel =
      existing.channel === 'whatsapp' ? 'WhatsApp order' : 'pickup order';
    const uniqueKey = `order:${existing.id}`;

    const result = await db.transaction(async (tx) => {
      const [claimed] = await tx
        .update(orders)
        .set({
          loyaltyAwarded: true,
          customerId: resolvedCustomerAndAccount.customer.id,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(orders.id, existing.id),
            eq(orders.status, 'completed'),
            eq(orders.loyaltyAwarded, false)
          )
        )
        .returning();

      if (!claimed) {
        return null;
      }

      await tx.insert(loyaltyTransactions).values({
        accountId: resolvedCustomerAndAccount.account.id,
        orderId: existing.id,
        type: 'earn',
        pointsDelta: 1,
        note: `Awarded for completed ${channelLabel} ${existing.referenceCode}`,
        uniqueOrderKey: uniqueKey,
      });

      const [updatedAccount] = await tx
        .update(loyaltyAccounts)
        .set({
          pointsBalance: sql`${loyaltyAccounts.pointsBalance} + 1`,
          completedMealsCount: sql`${loyaltyAccounts.completedMealsCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(loyaltyAccounts.id, resolvedCustomerAndAccount.account.id))
        .returning();

      return { order: claimed, account: updatedAccount };
    });

    if (!result) {
      res.status(409).json({ error: 'Loyalty point has already been awarded for this order.' });
      return;
    }

    const unlockedFreeMeal =
      result.account.pointsBalance >= settings.loyaltyMealsRequired &&
      result.account.pointsBalance % settings.loyaltyMealsRequired === 0;

    res.json({
      order: result.order,
      account: result.account,
      customer: resolvedCustomerAndAccount.customer,
      message: unlockedFreeMeal
        ? `+1 point awarded to ${resolvedCustomerAndAccount.customer.name} (+91 ${normalizedPhone})! Total: ${result.account.pointsBalance} pts — Free meal unlocked!`
        : `+1 point awarded to ${resolvedCustomerAndAccount.customer.name} (+91 ${normalizedPhone}). Total: ${result.account.pointsBalance} pts.`,
    });
  } catch (error) {
    const pgCode = (error as { code?: string; cause?: { code?: string } })?.code ??
      (error as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === '23505') {
      res.status(409).json({ error: 'Loyalty point has already been awarded for this order.' });
      return;
    }
    console.error('Award order loyalty error:', error);
    res.status(500).json({ error: 'Failed to award loyalty point.' });
  }
});

// --- Customers & Loyalty ---
app.get('/api/admin/customers', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [allCustomers, allAccounts, allOrders, settings] = await Promise.all([
      db.select().from(customers).orderBy(desc(customers.createdAt)),
      db.select().from(loyaltyAccounts),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      getSettingsRow(),
    ]);
    const accountMap = new Map(allAccounts.map((a) => [a.customerId, a]));

    const orderStatsByCustomerId = new Map<number, { count: number; totalSpentInr: number }>();
    const orderStatsByKey = new Map<string, { count: number; totalSpentInr: number }>();

    for (const o of allOrders) {
      if (o.status === 'cancelled' || o.status === 'rejected') continue;
      if (o.customerId != null) {
        const prev = orderStatsByCustomerId.get(o.customerId) ?? { count: 0, totalSpentInr: 0 };
        prev.count += 1;
        prev.totalSpentInr += o.totalInr;
        orderStatsByCustomerId.set(o.customerId, prev);
      } else {
        const key = `${o.customerPhone}::${o.customerName.trim().toLowerCase()}`;
        const prev = orderStatsByKey.get(key) ?? { count: 0, totalSpentInr: 0 };
        prev.count += 1;
        prev.totalSpentInr += o.totalInr;
        orderStatsByKey.set(key, prev);
      }
    }

    res.json({
      customers: allCustomers.map((c) => {
        const byId = orderStatsByCustomerId.get(c.id);
        const byKey = orderStatsByKey.get(`${c.phone}::${c.name.trim().toLowerCase()}`);
        const orderCount = (byId?.count ?? 0) + (byKey?.count ?? 0);
        const totalSpentInr = (byId?.totalSpentInr ?? 0) + (byKey?.totalSpentInr ?? 0);
        return {
          ...c,
          loyalty: accountMap.get(c.id) ?? null,
          orderCount,
          totalSpentInr,
        };
      }),
      mealsRequired: settings.loyaltyMealsRequired,
    });
  } catch (error) {
    console.error('Admin customers load error:', error);
    res.status(500).json({ error: 'Failed to load customers.' });
  }
});

app.post('/api/admin/customers', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, phone, birthday, whatsappConsent } = req.body as {
      name?: string;
      phone?: string;
      birthday?: string;
      whatsappConsent?: boolean;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter the customer name.' });
      return;
    }

    const normalized = normalizeIndianPhone(phone ?? '');
    if (!normalized) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    const { customer, account } = await upsertCustomerAndLoyalty({
      name: name.trim(),
      phone: normalized,
      birthday: birthday ?? '',
      whatsappConsent: Boolean(whatsappConsent),
    });

    res.status(201).json({
      customer,
      account,
      message: `Customer "${customer.name}" saved!`,
    });
  } catch (error) {
    console.error('Admin create customer error:', error);
    res.status(500).json({ error: 'Failed to save customer.' });
  }
});

app.get('/api/admin/customers/:id/orders', requireAuth, requireAdmin, async (req, res) => {
  try {
    const customerId = Number(req.params.id);
    if (!Number.isFinite(customerId)) {
      res.status(400).json({ error: 'Invalid customer ID.' });
      return;
    }

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, customerId))
      .limit(1);

    if (!customer) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }

    const matchingOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.customerPhone, customer.phone))
      .orderBy(desc(orders.createdAt));

    const customerNameNorm = customer.name.trim().toLowerCase();
    const customerOrders = matchingOrders.filter(
      (o) =>
        o.customerId === customer.id ||
        (o.customerId == null && o.customerName.trim().toLowerCase() === customerNameNorm)
    );

    const orderIds = customerOrders.map((o) => o.id);
    const items =
      orderIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
        : [];
    const itemsByOrder = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    res.json({
      customer,
      orders: customerOrders.map((o) => ({
        ...o,
        items: itemsByOrder.get(o.id) ?? [],
      })),
    });
  } catch (error) {
    console.error('Customer order history error:', error);
    res.status(500).json({ error: 'Failed to load customer order history.' });
  }
});

app.get('/api/admin/customers/:id/loyalty', requireAuth, requireAdmin, async (req, res) => {
  try {
    const customerId = Number(req.params.id);
    const [account] = await db
      .select()
      .from(loyaltyAccounts)
      .where(eq(loyaltyAccounts.customerId, customerId))
      .limit(1);

    if (!account) {
      res.json({ account: null, transactions: [] });
      return;
    }

    const transactions = await db
      .select()
      .from(loyaltyTransactions)
      .where(eq(loyaltyTransactions.accountId, account.id))
      .orderBy(desc(loyaltyTransactions.createdAt));

    res.json({ account, transactions });
  } catch (error) {
    console.error('Customer loyalty history error:', error);
    res.status(500).json({ error: 'Failed to load loyalty history.' });
  }
});

app.post('/api/admin/loyalty/adjust', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { phone, customerId, action, note } = req.body as {
      phone?: string;
      customerId?: number;
      action?: 'add_meal' | 'redeem_free_meal';
      note?: string;
    };

    const normalized = normalizeIndianPhone(phone ?? '');
    if (!normalized && !customerId) {
      res.status(400).json({ error: 'Please provide a valid 10-digit Indian mobile number.' });
      return;
    }

    const [customer] = customerId
      ? await db.select().from(customers).where(eq(customers.id, Number(customerId))).limit(1)
      : await db
          .select()
          .from(customers)
          .where(eq(customers.phone, normalized!))
          .orderBy(desc(customers.updatedAt), desc(customers.id))
          .limit(1);

    if (!customer) {
      res.status(404).json({ error: 'Customer not found with that mobile number.' });
      return;
    }

    const settings = await getSettingsRow();
    const { account } = await upsertCustomerAndLoyalty({
      name: customer.name,
      phone: customer.phone,
    });

    if (action === 'add_meal') {
      await db.insert(loyaltyTransactions).values({
        accountId: account.id,
        type: 'earn',
        pointsDelta: 1,
        note: note?.trim() || 'Verified dine-in / takeaway meal credited by staff',
      });
      const [updated] = await db
        .update(loyaltyAccounts)
        .set({
          pointsBalance: account.pointsBalance + 1,
          completedMealsCount: account.completedMealsCount + 1,
          updatedAt: new Date(),
        })
        .where(eq(loyaltyAccounts.id, account.id))
        .returning();
      res.json({ account: updated, message: '1 verified meal point added.' });
      return;
    }

    if (action === 'redeem_free_meal') {
      const required = Math.max(1, settings.loyaltyMealsRequired);
      if (account.pointsBalance < required) {
        res.status(400).json({
          error: `Customer has ${account.pointsBalance} points and needs ${required} points to redeem a free meal.`,
        });
        return;
      }
      await db.insert(loyaltyTransactions).values({
        accountId: account.id,
        type: 'redeem_free_meal',
        pointsDelta: -required,
        note: note?.trim() || '11th Meal Free reward redeemed',
      });
      const [updated] = await db
        .update(loyaltyAccounts)
        .set({
          pointsBalance: account.pointsBalance - required,
          freeMealsRedeemed: account.freeMealsRedeemed + 1,
          updatedAt: new Date(),
        })
        .where(eq(loyaltyAccounts.id, account.id))
        .returning();
      res.json({ account: updated, message: 'Free meal reward redeemed!' });
      return;
    }
    res.status(400).json({ error: 'Unsupported loyalty action.' });
  } catch (error) {
    console.error('Loyalty adjust error:', error);
    res.status(500).json({ error: 'Failed to update loyalty account.' });
  }
});

// --- Feedback Management ---
app.get('/api/admin/feedback', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(customerFeedback)
      .orderBy(desc(customerFeedback.createdAt));
    res.json({ feedback: rows });
  } catch (error) {
    console.error('Admin feedback load error:', error);
    res.status(500).json({ error: 'Failed to load feedback.' });
  }
});

app.patch('/api/admin/feedback/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid feedback ID.' });
      return;
    }
    const { status } = req.body as { status?: string };
    if (!status || !['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Invalid feedback status.' });
      return;
    }
    const [existing] = await db
      .select()
      .from(customerFeedback)
      .where(eq(customerFeedback.id, id))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }
    if (existing.status === 'approved' && status === 'approved') {
      res.status(409).json({ error: 'This feedback has already been approved.' });
      return;
    }
    const [updated] = await db
      .update(customerFeedback)
      .set({ status })
      .where(eq(customerFeedback.id, id))
      .returning();
    res.json({ feedback: updated });
  } catch (error) {
    console.error('Feedback update error:', error);
    res.status(500).json({ error: 'Failed to update review status.' });
  }
});

// --- Gallery Management ---
app.get('/api/admin/gallery', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(galleryImages)
      .orderBy(asc(galleryImages.sortOrder), desc(galleryImages.id));
    res.json({ gallery: rows });
  } catch (error) {
    console.error('Admin gallery load error:', error);
    res.status(500).json({ error: 'Failed to load gallery.' });
  }
});

app.post('/api/admin/gallery', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, category, caption, imageUrl, isGenuinePhoto } = req.body as {
      title?: string;
      category?: string;
      caption?: string;
      imageUrl?: string;
      isGenuinePhoto?: boolean;
    };
    if (!title || !imageUrl) {
      res.status(400).json({ error: 'Image title and photo are required.' });
      return;
    }
    const [created] = await db
      .insert(galleryImages)
      .values({
        title: title.trim(),
        category: (category ?? 'Signature Dishes').trim(),
        caption: (caption ?? '').trim(),
        imageUrl: imageUrl.trim(),
        isGenuinePhoto: isGenuinePhoto !== false,
        sortOrder: 0,
      })
      .returning();
    res.status(201).json({ image: created });
  } catch (error) {
    console.error('Gallery create error:', error);
    res.status(500).json({ error: 'Failed to add gallery photo.' });
  }
});

app.put('/api/admin/gallery/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = req.body as Partial<typeof galleryImages.$inferInsert>;
    const [updated] = await db
      .update(galleryImages)
      .set({
        ...(body.title !== undefined ? { title: body.title.trim() } : {}),
        ...(body.category !== undefined ? { category: body.category.trim() } : {}),
        ...(body.caption !== undefined ? { caption: body.caption.trim() } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl.trim() } : {}),
        ...(body.isGenuinePhoto !== undefined ? { isGenuinePhoto: Boolean(body.isGenuinePhoto) } : {}),
      })
      .where(eq(galleryImages.id, id))
      .returning();
    res.json({ image: updated });
  } catch (error) {
    console.error('Gallery update error:', error);
    res.status(500).json({ error: 'Failed to update gallery photo.' });
  }
});

app.delete('/api/admin/gallery/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.delete(galleryImages).where(eq(galleryImages.id, Number(req.params.id)));
    res.json({ success: true });
  } catch (error) {
    console.error('Gallery delete error:', error);
    res.status(500).json({ error: 'Failed to delete gallery photo.' });
  }
});

// --- Website Settings & Admins ---
app.get('/api/admin/settings', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const settings = await getSettingsRow();
    const admins = await db.select().from(adminUsers).orderBy(asc(adminUsers.id));
    res.json({ settings, admins });
  } catch (error) {
    console.error('Admin settings load error:', error);
    res.status(500).json({ error: 'Failed to load website settings.' });
  }
});

app.put('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const current = await getSettingsRow();
    const body = req.body as Partial<typeof restaurantSettings.$inferInsert>;

    const normalizedWaNumber =
      body.whatsappNumber !== undefined
        ? normalizeWhatsappNumber(body.whatsappNumber)
        : undefined;
    if (normalizedWaNumber !== undefined && normalizedWaNumber !== '' && normalizedWaNumber.length < 10) {
      res.status(400).json({
        error: 'Please enter a valid WhatsApp mobile number (10 digits or with country code).',
      });
      return;
    }

    const [updated] = await db
      .update(restaurantSettings)
      .set({
        ...(body.restaurantName !== undefined ? { restaurantName: body.restaurantName.trim() } : {}),
        ...(body.tagline !== undefined ? { tagline: body.tagline.trim() } : {}),
        ...(body.address !== undefined ? { address: body.address.trim() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone.trim() } : {}),
        ...(normalizedWaNumber !== undefined ? { whatsappNumber: normalizedWaNumber } : {}),
        ...(body.whatsappNotificationsEnabled !== undefined
          ? { whatsappNotificationsEnabled: Boolean(body.whatsappNotificationsEnabled) }
          : {}),
        ...(body.openTimeIst !== undefined ? { openTimeIst: body.openTimeIst } : {}),
        ...(body.closeTimeIst !== undefined ? { closeTimeIst: body.closeTimeIst } : {}),
        ...(body.isTemporarilyClosed !== undefined
          ? { isTemporarilyClosed: Boolean(body.isTemporarilyClosed) }
          : {}),
        ...(body.closureNote !== undefined ? { closureNote: body.closureNote.trim() } : {}),
        ...(body.googleRatingText !== undefined ? { googleRatingText: body.googleRatingText.trim() } : {}),
        ...(body.googleReviewUrl !== undefined ? { googleReviewUrl: body.googleReviewUrl.trim() } : {}),
        ...(body.promotionalBanner !== undefined
          ? { promotionalBanner: body.promotionalBanner.trim() }
          : {}),
        ...(body.loyaltyMealsRequired !== undefined
          ? { loyaltyMealsRequired: Math.max(1, Math.round(Number(body.loyaltyMealsRequired) || 10)) }
          : {}),
        ...(body.allowStackedDiscounts !== undefined
          ? { allowStackedDiscounts: Boolean(body.allowStackedDiscounts) }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(restaurantSettings.id, current.id))
      .returning();

    res.json({ settings: updated });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to save settings.' });
  }
});

app.post('/api/admin/admins', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { email, name } = req.body as { email?: string; name?: string };
    const cleanEmail = (email ?? '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid Google email address.' });
      return;
    }
    const [created] = await db
      .insert(adminUsers)
      .values({
        email: cleanEmail,
        name: (name ?? 'Manager').trim(),
        role: 'manager',
      })
      .onConflictDoNothing()
      .returning();
    res.status(201).json({ admin: created });
  } catch (error) {
    console.error('Add admin error:', error);
    res.status(500).json({ error: 'Failed to add admin email.' });
  }
});

app.delete('/api/admin/admins/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.adminRecord?.id === targetId) {
      res.status(400).json({ error: 'You cannot remove your own currently active admin account.' });
      return;
    }
    await db.delete(adminUsers).where(eq(adminUsers.id, targetId));
    res.json({ success: true });
  } catch (error) {
    console.error('Remove admin error:', error);
    res.status(500).json({ error: 'Failed to remove admin account.' });
  }
});

// ======================= VITE / PRODUCTION SERVING =======================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Guma Gumalu server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
