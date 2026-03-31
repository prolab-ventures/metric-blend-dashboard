const express = require('express');
const router = express.Router();

// ┌─────────────────────────────────────────────┐
// │  Google Ads / Analytics — SCAFFOLD           │
// │  Requires: GOOGLE_CLIENT_ID,                 │
// │            GOOGLE_CLIENT_SECRET,             │
// │            GOOGLE_REFRESH_TOKEN,             │
// │            GOOGLE_DEVELOPER_TOKEN            │
// └─────────────────────────────────────────────┘

function checkConfig() {
  const required = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN'];
  const missing = required.filter(k => !process.env[k]);
  if (missing.length > 0) {
    return { configured: false, missing };
  }
  return { configured: true };
}

// GET /api/google/status
router.get('/status', (req, res) => {
  const config = checkConfig();
  res.json({
    platform: 'google',
    configured: config.configured,
    missing: config.missing || [],
    message: config.configured
      ? 'Google Ads is connected'
      : `Missing environment variables: ${config.missing.join(', ')}`,
  });
});

// GET /api/google/insights — placeholder
router.get('/insights', async (req, res) => {
  const config = checkConfig();
  if (!config.configured) {
    return res.status(503).json({
      error: 'Google Ads not configured',
      missing: config.missing,
    });
  }

  // TODO: Implement Google Ads API call using google-ads-api package
  // Will need OAuth2 token refresh and Google Ads Query Language (GAQL)
  res.json({
    message: 'Google Ads integration ready — implementation pending credentials',
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenue: 0,
    roas: 0,
    cpa: 0,
  });
});

// GET /api/google/campaigns — placeholder
router.get('/campaigns', async (req, res) => {
  const config = checkConfig();
  if (!config.configured) {
    return res.status(503).json({
      error: 'Google Ads not configured',
      missing: config.missing,
    });
  }

  res.json({
    message: 'Google Ads campaigns — implementation pending credentials',
    campaigns: [],
  });
});

module.exports = router;
