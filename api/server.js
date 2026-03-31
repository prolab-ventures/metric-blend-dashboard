const express = require('express');
const cors = require('cors');
const metaRoutes = require('./routes/meta');
const googleRoutes = require('./routes/google');
const shopifyRoutes = require('./routes/shopify');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
}));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    services: {
      meta: !!process.env.META_ACCESS_TOKEN,
      google: !!process.env.GOOGLE_CLIENT_ID,
      shopify: !!process.env.SHOPIFY_ACCESS_TOKEN,
    }
  });
});

// Platform routes
app.use('/api/meta', metaRoutes);
app.use('/api/google', googleRoutes);
app.use('/api/shopify', shopifyRoutes);

app.listen(PORT, () => {
  console.log(`Metric Blend API running on port ${PORT}`);
});
