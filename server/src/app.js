const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');

const subscriptionRoutes = require('./routes/subscriptionRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const { BILLING_CYCLES, CATEGORIES, STATUSES, CURRENCIES } = require('./utils/billingUtils');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    })
  );
  app.use(express.json({ limit: '256kb' }));

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({
      success: true,
      data: {
        status: 'ok',
        database: dbState,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.get('/api/meta', (_req, res) => {
    res.json({
      success: true,
      data: {
        categories: CATEGORIES,
        billingCycles: BILLING_CYCLES,
        statuses: STATUSES,
        currencies: CURRENCIES,
      },
    });
  });

  app.use('/api/subscriptions', subscriptionRoutes);
  app.use('/api/settings', settingsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
