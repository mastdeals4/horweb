import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import {
  getRazorpayClient,
  getRazorpayKeyId,
  isRazorpayConfigured,
  verifyPaymentSignature,
} from "../lib/razorpay";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "../lib/supabase-admin";
import { logger } from "../lib/logger";

const router: IRouter = Router();

type CustomerRow = {
  id: string;
  category: string | null;
  name: string | null;
  email: string | null;
};

interface AuthenticatedReq extends Request {
  authUser: { id: string; email: string };
  authCustomer: CustomerRow;
}

async function requireSupabaseAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isSupabaseAdminConfigured()) {
    res.status(503).json({ error: "supabase_not_configured" });
    return;
  }

  const header = req.header("authorization") ?? req.header("Authorization");
  const match = header?.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: "missing_token" });
    return;
  }
  const token = match[1]!.trim();

  const sb = getSupabaseAdmin();
  const { data: userResult, error: userErr } = await sb.auth.getUser(token);
  if (userErr || !userResult?.user || !userResult.user.email) {
    req.log.warn({ err: userErr }, "Invalid Supabase token on checkout");
    res.status(401).json({ error: "invalid_token" });
    return;
  }

  const email = userResult.user.email.trim().toLowerCase();

  const { data: existing } = await sb
    .from("customers")
    .select("id, category, name, email")
    .ilike("email", email)
    .limit(1)
    .maybeSingle();

  let customer = existing as CustomerRow | null;
  if (!customer?.id) {
    const { data: created, error: createErr } = await sb
      .from("customers")
      .insert({
        name: userResult.user.user_metadata?.["name"] ?? email.split("@")[0],
        email,
        phone: userResult.user.user_metadata?.["phone"] ?? null,
        category: "B2C",
      })
      .select("id, category, name, email")
      .single();
    if (createErr || !created) {
      req.log.error({ err: createErr }, "Failed to auto-create customer for authed user");
      res.status(500).json({ error: "customer_resolve_failed" });
      return;
    }
    customer = created as CustomerRow;
  }

  (req as AuthenticatedReq).authUser = { id: userResult.user.id, email };
  (req as AuthenticatedReq).authCustomer = customer;
  next();
}

const CartItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().positive(),
});

const CustomerSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().min(4),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  pincode: z.string().nullable().optional(),
});

interface PricedItem {
  product_id: string;
  product_name: string;
  unit: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

async function isShoppingModeOn(): Promise<boolean> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("settings")
    .select("value")
    .eq("key", "shopping_mode")
    .maybeSingle();

  if (error) {
    logger.warn({ err: error }, "Could not read settings.shopping_mode");
    return false;
  }
  return (data as { value?: string } | null)?.value === "on";
}

async function priceCartLines(
  items: { product_id: string; quantity: number }[],
  customerId: string | null,
): Promise<PricedItem[]> {
  const sb = getSupabaseAdmin();
  const productIds = items.map((i) => i.product_id);

  const { data: products, error: prodErr } = await sb
    .from("products")
    .select("id, name, unit, selling_price, is_active")
    .in("id", productIds);

  if (prodErr) {
    throw new Error(`Could not load products: ${prodErr.message}`);
  }

  type ProductRow = {
    id: string;
    name: string;
    unit: string | null;
    selling_price: number | null;
    is_active: boolean;
  };

  const productMap = new Map<string, ProductRow>();
  for (const p of (products ?? []) as ProductRow[]) {
    productMap.set(p.id, p);
  }

  const rateMap = new Map<string, number>();
  if (customerId) {
    const { data: rates } = await sb
      .from("customer_rate_cards")
      .select("product_id, rate")
      .eq("customer_id", customerId)
      .in("product_id", productIds);

    for (const r of (rates ?? []) as Array<{ product_id: string; rate: number | null }>) {
      if (typeof r.rate === "number" && r.rate > 0) {
        rateMap.set(r.product_id, r.rate);
      }
    }
  }

  const priced: PricedItem[] = [];
  for (const item of items) {
    const product = productMap.get(item.product_id);
    if (!product) {
      throw new Error(`Product not found: ${item.product_id}`);
    }
    if (!product.is_active) {
      throw new Error(`Product not available: ${product.name}`);
    }
    const rate =
      rateMap.get(item.product_id) ??
      (typeof product.selling_price === "number" ? product.selling_price : null);
    if (rate === null || rate <= 0) {
      throw new Error(`Product has no price set: ${product.name}`);
    }

    priced.push({
      product_id: item.product_id,
      product_name: product.name,
      unit: product.unit,
      quantity: item.quantity,
      unit_price: rate,
      total_price: rate * item.quantity,
    });
  }
  return priced;
}

function totalOf(priced: PricedItem[]): number {
  return priced.reduce((sum, it) => sum + it.total_price, 0);
}

const CreateOrderSchema = z.object({
  items: z.array(CartItemSchema).min(1).max(50),
});

router.post("/razorpay/order", requireSupabaseAuth, async (req, res) => {
  const authedReq = req as AuthenticatedReq;

  if (!isRazorpayConfigured()) {
    res.status(503).json({
      error: "razorpay_not_configured",
      message:
        "Razorpay is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
    });
    return;
  }

  const parsed = CreateOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", details: parsed.error.flatten() });
    return;
  }

  try {
    if (!(await isShoppingModeOn())) {
      res.status(403).json({
        error: "shopping_mode_off",
        message: "Direct checkout is currently disabled. Please send an inquiry instead.",
      });
      return;
    }
  } catch (err) {
    req.log.error({ err }, "shopping mode check failed");
    res.status(500).json({ error: "shopping_mode_check_failed" });
    return;
  }

  let priced: PricedItem[];
  try {
    priced = await priceCartLines(parsed.data.items, authedReq.authCustomer.id);
  } catch (err) {
    res.status(400).json({
      error: "pricing_failed",
      message: err instanceof Error ? err.message : "Could not price cart.",
    });
    return;
  }

  const totalInr = totalOf(priced);
  const amountPaise = Math.round(totalInr * 100);
  if (amountPaise <= 0) {
    res.status(400).json({ error: "empty_amount" });
    return;
  }

  try {
    const rzp = getRazorpayClient();
    const receipt = `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

    const order = await rzp.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes: { source: "heer_website", item_count: String(priced.length) },
    });

    res.json({
      razorpay_order_id: order.id,
      razorpay_key_id: getRazorpayKeyId(),
      amount_paise: amountPaise,
      amount_inr: totalInr,
      currency: "INR",
      receipt,
      items: priced,
    });
  } catch (err) {
    req.log.error({ err }, "Razorpay order creation failed");
    res.status(502).json({ error: "razorpay_order_failed", message: String((err as Error)?.message ?? err) });
  }
});

const VerifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  customer: CustomerSchema,
  items: z.array(CartItemSchema).min(1).max(50),
});

router.post("/razorpay/verify", requireSupabaseAuth, async (req, res) => {
  const authedReq = req as AuthenticatedReq;

  if (!isRazorpayConfigured()) {
    res.status(503).json({ error: "razorpay_not_configured" });
    return;
  }

  const parsed = VerifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", details: parsed.error.flatten() });
    return;
  }

  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    customer,
    items,
  } = parsed.data;

  if (
    !verifyPaymentSignature({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    })
  ) {
    req.log.warn({ razorpay_order_id }, "Invalid Razorpay signature");
    res.status(400).json({ error: "invalid_signature" });
    return;
  }

  const sb = getSupabaseAdmin();

  const { data: existing } = await sb
    .from("sales_orders")
    .select("id, so_number, notes")
    .ilike("notes", `%${razorpay_payment_id}%`)
    .limit(1)
    .maybeSingle();

  if (existing && (existing as { id?: string }).id) {
    const ex = existing as { id: string; so_number: string };
    req.log.info(
      { razorpay_payment_id, salesOrderId: ex.id },
      "Idempotent re-verify hit — order already saved",
    );
    res.json({
      success: true,
      sales_order_id: ex.id,
      so_number: ex.so_number,
      razorpay_payment_id,
      idempotent: true,
    });
    return;
  }

  let priced: PricedItem[];
  try {
    priced = await priceCartLines(items, authedReq.authCustomer.id);
  } catch (err) {
    req.log.error(
      { err, razorpay_payment_id },
      "Pricing failed AFTER successful payment — manual reconciliation required",
    );
    res.status(500).json({
      error: "pricing_failed",
      message: err instanceof Error ? err.message : "Could not price cart.",
      razorpay_payment_id,
    });
    return;
  }
  const subtotal = totalOf(priced);
  const expectedPaise = Math.round(subtotal * 100);

  try {
    const rzp = getRazorpayClient();
    const payment = (await rzp.payments.fetch(razorpay_payment_id)) as {
      order_id?: string;
      amount?: number;
      currency?: string;
      status?: string;
    };

    if (!payment || payment.order_id !== razorpay_order_id) {
      req.log.warn(
        { razorpay_payment_id, razorpay_order_id, fetched_order_id: payment?.order_id },
        "Payment order_id does not match",
      );
      res.status(400).json({ error: "payment_order_mismatch" });
      return;
    }
    if (payment.currency !== "INR") {
      res.status(400).json({ error: "payment_currency_mismatch", currency: payment.currency });
      return;
    }
    if (payment.status !== "captured") {
      req.log.warn({ razorpay_payment_id, status: payment.status }, "Payment not captured");
      res.status(400).json({ error: "payment_not_captured", status: payment.status });
      return;
    }
    if (typeof payment.amount !== "number" || payment.amount !== expectedPaise) {
      req.log.warn(
        { razorpay_payment_id, paid_paise: payment.amount, expected_paise: expectedPaise },
        "Paid amount does not match recomputed cart total — possible tampering",
      );
      res.status(400).json({
        error: "amount_mismatch",
        paid_paise: payment.amount,
        expected_paise: expectedPaise,
      });
      return;
    }
  } catch (err) {
    req.log.error({ err, razorpay_payment_id }, "Razorpay payment fetch failed");
    res.status(502).json({
      error: "razorpay_fetch_failed",
      message: String((err as Error)?.message ?? err),
    });
    return;
  }

  const customerId = authedReq.authCustomer.id;
  const customerName =
    customer.name?.trim() || authedReq.authCustomer.name || authedReq.authUser.email;
  const customerEmail = authedReq.authUser.email;

  const today = new Date();
  const yyyymmdd = `${today.getUTCFullYear()}${String(today.getUTCMonth() + 1).padStart(2, "0")}${String(today.getUTCDate()).padStart(2, "0")}`;
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  const soNumber = `WEB-${yyyymmdd}-${random}`;

  const notes = [
    `Razorpay Order: ${razorpay_order_id}`,
    `Razorpay Payment: ${razorpay_payment_id}`,
    `Source: heer_website`,
    `Customer Email: ${customerEmail}`,
  ].join("\n");

  const { data: orderRow, error: orderErr } = await sb
    .from("sales_orders")
    .insert({
      so_number: soNumber,
      customer_id: customerId,
      customer_name: customerName,
      customer_phone: customer.phone,
      customer_address: customer.address ?? null,
      customer_city: customer.city ?? null,
      customer_state: customer.state ?? null,
      customer_pincode: customer.pincode ?? null,
      so_date: today.toISOString().slice(0, 10),
      status: "confirmed",
      subtotal,
      tax_amount: 0,
      courier_charges: 0,
      discount_amount: 0,
      total_amount: subtotal,
      notes,
      is_b2b: false,
    })
    .select("id, so_number")
    .single();

  if (orderErr || !orderRow) {
    req.log.error(
      { err: orderErr, razorpay_order_id, razorpay_payment_id },
      "sales_orders insert failed AFTER successful payment — manual reconciliation required",
    );
    res.status(500).json({
      error: "order_create_failed",
      message: "Payment captured but order record failed to save. Please contact support.",
      razorpay_payment_id,
    });
    return;
  }

  const salesOrderId = (orderRow as { id: string; so_number: string }).id;
  const finalSoNumber = (orderRow as { id: string; so_number: string }).so_number;

  const itemRows = priced.map((item) => ({
    sales_order_id: salesOrderId,
    product_id: item.product_id,
    product_name: item.product_name,
    unit: item.unit,
    quantity: item.quantity,
    unit_price: item.unit_price,
    total_price: item.total_price,
  }));

  const { error: itemsErr } = await sb.from("sales_order_items").insert(itemRows);

  if (itemsErr) {
    req.log.error(
      { err: itemsErr, salesOrderId },
      "sales_order_items insert failed AFTER order created — manual reconciliation required",
    );
  }

  logger.info(
    { salesOrderId, soNumber: finalSoNumber, razorpay_payment_id, total: subtotal },
    "Web order placed",
  );

  res.json({
    success: true,
    sales_order_id: salesOrderId,
    so_number: finalSoNumber,
    razorpay_payment_id,
  });
});

export default router;
