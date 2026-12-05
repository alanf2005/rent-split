import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';

import authRoutes from './routes/auth.js';                   // Person 1
import householdRoutes from './routes/households.js';        // Person 1
import expenseRoutes from './routes/expenses.js';            // Person 2
import paymentRoutes from './routes/payments.js';            // Person 2
import balanceRoutes from './routes/balances.js';            // Person 2
import choreRoutes from './routes/chores.js';                // Person 3
import notificationRoutes from './routes/notifications.js';  // Person 3

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/households', householdRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/balances', balanceRoutes);
app.use('/api/chores', choreRoutes);
app.use('/api/notifications', notificationRoutes);

// Any error thrown in a route ends up here instead of crashing the server
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(process.env.PORT, () =>
      console.log(`API running on http://localhost:${process.env.PORT}`));
  })
  .catch(err => {
    console.error('DB connection failed:', err.message);
    process.exit(1);
  });