require('dotenv').config();  

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cron = require('node-cron');
const loanRoutes = require('./routes/loanRoutes');
const { checkAndSendReminders } = require('./services/reminderService');

const app = express();

// Middleware
// app.use(cors({
//   origin: process.env.FRONTEND_URL || 'http://localhost:5174',
//   credentials: true
// }));

app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/loans', loanRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({ message: 'Loan Reminder System API' });
});

// Schedule cron job to run daily at 9:00 AM
// cron.schedule('0 9 * * *', async () => {
//   console.log('Running scheduled reminder check at 9:00 AM');
//   await checkAndSendReminders();
// });

// Also run every hour for testing (optional - remove in production)
cron.schedule('0 * * * *', async () => {
  console.log('Running hourly reminder check');
  await checkAndSendReminders();
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});