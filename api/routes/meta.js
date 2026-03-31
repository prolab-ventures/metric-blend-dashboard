const express = require('express');
const fetch = require('node-fetch');
const router = express.Router();

const META_BASE = 'https://graph.facebook.com/v21.0';

function getToken() {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) throw new Error('META_ACCESS_TOKEN not configured');
  return token;
}

// GET /api/meta/accounts — list ad accounts
router.get('/accounts', async (req, res) => {
  try {
    const token = getToken();
    const resp = await fetch(
      `${META_BASE}/me/adaccounts?fields=id,name,account_status,currency,balance&access_token=${token}`
    );
    const data = await resp.json();
    if (data.error) return res.status(400).json({ error: data.error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/meta/insights?account_id=act_xxx&date_preset=last_30d
router.get('/insights', async (req, res) => {
  try {
    const token = getToken();
    const { account_id, date_preset = 'last_30d' } = req.query;
    if (!account_id) return res.status(400).json({ error: 'account_id is required' });

    const fields = [
      'spend', 'impressions', 'clicks', 'ctr', 'cpc', 'cpm',
      'actions', 'action_values', 'purchase_roas',
      'reach', 'frequency'
    ].join(',');

    const resp = await fetch(
      `${META_BASE}/${account_id}/insights?fields=${fields}&date_preset=${date_preset}&access_token=${token}`
    );
    const data = await resp.json();
    if (data.error) return res.status(400).json({ error: data.error.message });

    // Flatten Meta's nested actions into a cleaner format
    const raw = data.data?.[0] || {};
    const purchases = raw.actions?.find(a => a.action_type === 'purchase');
    const purchaseValue = raw.action_values?.find(a => a.action_type === 'purchase');
    const roas = raw.purchase_roas?.[0]?.value;

    res.json({
      spend: parseFloat(raw.spend || 0),
      impressions: parseInt(raw.impressions || 0),
      clicks: parseInt(raw.clicks || 0),
      ctr: parseFloat(raw.ctr || 0),
      cpc: parseFloat(raw.cpc || 0),
      cpm: parseFloat(raw.cpm || 0),
      reach: parseInt(raw.reach || 0),
      frequency: parseFloat(raw.frequency || 0),
      purchases: parseInt(purchases?.value || 0),
      revenue: parseFloat(purchaseValue?.value || 0),
      roas: parseFloat(roas || 0),
      cpa: purchases?.value ? parseFloat(raw.spend) / parseInt(purchases.value) : 0,
      raw: raw,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/meta/insights/daily?account_id=act_xxx&date_preset=last_30d
router.get('/insights/daily', async (req, res) => {
  try {
    const token = getToken();
    const { account_id, date_preset = 'last_30d' } = req.query;
    if (!account_id) return res.status(400).json({ error: 'account_id is required' });

    const fields = 'spend,impressions,clicks,actions,action_values,purchase_roas';

    const resp = await fetch(
      `${META_BASE}/${account_id}/insights?fields=${fields}&date_preset=${date_preset}&time_increment=1&access_token=${token}`
    );
    const data = await resp.json();
    if (data.error) return res.status(400).json({ error: data.error.message });

    const daily = (data.data || []).map(day => {
      const purchases = day.actions?.find(a => a.action_type === 'purchase');
      const purchaseValue = day.action_values?.find(a => a.action_type === 'purchase');
      return {
        date: day.date_start,
        spend: parseFloat(day.spend || 0),
        impressions: parseInt(day.impressions || 0),
        clicks: parseInt(day.clicks || 0),
        purchases: parseInt(purchases?.value || 0),
        revenue: parseFloat(purchaseValue?.value || 0),
      };
    });

    res.json({ daily });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/meta/campaigns?account_id=act_xxx
router.get('/campaigns', async (req, res) => {
  try {
    const token = getToken();
    const { account_id } = req.query;
    if (!account_id) return res.status(400).json({ error: 'account_id is required' });

    const fields = 'id,name,status,objective,daily_budget,lifetime_budget';
    const resp = await fetch(
      `${META_BASE}/${account_id}/campaigns?fields=${fields}&limit=50&access_token=${token}`
    );
    const data = await resp.json();
    if (data.error) return res.status(400).json({ error: data.error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
