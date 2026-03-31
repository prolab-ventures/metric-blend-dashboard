const express = require('express');
const fetch = require('node-fetch');
const router = express.Router();

// ┌─────────────────────────────────────────────┐
// │  Shopify Admin API — SCAFFOLD                │
// │  Requires: SHOPIFY_STORE_DOMAIN,             │
// │            SHOPIFY_ACCESS_TOKEN              │
// └─────────────────────────────────────────────┘

function checkConfig() {
  const required = ['SHOPIFY_STORE_DOMAIN', 'SHOPIFY_ACCESS_TOKEN'];
  const missing = required.filter(k => !process.env[k]);
  if (missing.length > 0) {
    return { configured: false, missing };
  }
  return { configured: true };
}

function shopifyFetch(endpoint) {
  const domain = process.env.SHOPIFY_STORE_DOMAIN; // e.g. "mystore.myshopify.com"
  const token = process.env.SHOPIFY_ACCESS_TOKEN;
  return fetch(`https://${domain}/admin/api/2024-10/${endpoint}`, {
    headers: {
      'X-Shopify-Access-Token': token,
      'Content-Type': 'application/json',
    },
  });
}

// GET /api/shopify/status
router.get('/status', (req, res) => {
  const config = checkConfig();
  res.json({
    platform: 'shopify',
    configured: config.configured,
    missing: config.missing || [],
    message: config.configured
      ? 'Shopify is connected'
      : `Missing environment variables: ${config.missing.join(', ')}`,
  });
});

// GET /api/shopify/orders?status=any&created_at_min=2024-01-01
router.get('/orders', async (req, res) => {
  const config = checkConfig();
  if (!config.configured) {
    return res.status(503).json({ error: 'Shopify not configured', missing: config.missing });
  }

  try {
    const { status = 'any', created_at_min, limit = 50 } = req.query;
    let endpoint = `orders.json?status=${status}&limit=${limit}`;
    if (created_at_min) endpoint += `&created_at_min=${created_at_min}`;

    const resp = await shopifyFetch(endpoint);
    const data = await resp.json();
    if (data.errors) return res.status(400).json({ error: data.errors });

    const orders = data.orders || [];
    const revenue = orders.reduce((sum, o) => sum + parseFloat(o.total_price || 0), 0);
    const refunds = orders.filter(o => o.financial_status === 'refunded').length;

    res.json({
      total_orders: orders.length,
      revenue,
      aov: orders.length ? revenue / orders.length : 0,
      refund_count: refunds,
      refund_rate: orders.length ? (refunds / orders.length * 100) : 0,
      orders: orders.map(o => ({
        id: o.id,
        name: o.name,
        total_price: o.total_price,
        financial_status: o.financial_status,
        fulfillment_status: o.fulfillment_status,
        created_at: o.created_at,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/shopify/products
router.get('/products', async (req, res) => {
  const config = checkConfig();
  if (!config.configured) {
    return res.status(503).json({ error: 'Shopify not configured', missing: config.missing });
  }

  try {
    const { limit = 50 } = req.query;
    const resp = await shopifyFetch(`products.json?limit=${limit}`);
    const data = await resp.json();
    if (data.errors) return res.status(400).json({ error: data.errors });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/shopify/summary — revenue, orders, AOV for dashboard
router.get('/summary', async (req, res) => {
  const config = checkConfig();
  if (!config.configured) {
    return res.status(503).json({ error: 'Shopify not configured', missing: config.missing });
  }

  try {
    const { days = 30 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));
    const created_at_min = since.toISOString();

    const resp = await shopifyFetch(`orders.json?status=any&limit=250&created_at_min=${created_at_min}`);
    const data = await resp.json();
    if (data.errors) return res.status(400).json({ error: data.errors });

    const orders = data.orders || [];
    const revenue = orders.reduce((sum, o) => sum + parseFloat(o.total_price || 0), 0);
    const refunds = orders.filter(o => o.financial_status === 'refunded').length;

    res.json({
      period_days: parseInt(days),
      revenue,
      orders: orders.length,
      aov: orders.length ? revenue / orders.length : 0,
      refund_rate: orders.length ? (refunds / orders.length * 100) : 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
