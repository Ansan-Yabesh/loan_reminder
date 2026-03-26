const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Loan = require('../models/Loan');
const { sendReminderEmail, checkAndSendImmediateReminder } = require('../services/reminderService');

// Validation rules
const loanValidation = [
  body('email').isEmail().normalizeEmail(),
  body('dueDate').isISO8601().toDate(),
  body('borrowerName').optional().trim(),
  body('loanAmount').optional().isNumeric(),
  body('notes').optional().trim()
];

// Create new loan
router.post('/', loanValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const loan = new Loan(req.body);
    await loan.save();

    // Check if immediate reminder needed
    const reminderSent = await checkAndSendImmediateReminder(loan);
    
    if (reminderSent) {
      loan.reminderSent = true;
      loan.reminderSentAt = new Date();
      loan.status = 'reminded';
      await loan.save();
    }

    res.status(201).json({
      success: true,
      data: loan,
      reminderSent: reminderSent
    });
  } catch (error) {
    console.error('Error creating loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Get all loans with filters
router.get('/', async (req, res) => {
  try {
    const { status, startDate, endDate, page = 1, limit = 10 } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.dueDate = {};
      if (startDate) query.dueDate.$gte = new Date(startDate);
      if (endDate) query.dueDate.$lte = new Date(endDate);
    }

    const loans = await Loan.find(query)
      .sort({ dueDate: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Loan.countDocuments(query);

    res.json({
      success: true,
      data: loans,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching loans:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Get dashboard stats
router.get('/stats', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const threeDaysFromNow = new Date(today);
    threeDaysFromNow.setDate(today.getDate() + 3);

    // Upcoming reminders (due in next 3 days, not reminded)
    const upcoming = await Loan.countDocuments({
      dueDate: { $gte: today, $lte: threeDaysFromNow },
      reminderSent: false,
      status: 'upcoming'
    });

    // Total reminders sent today
    const todayStart = new Date(today);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const sentToday = await Loan.countDocuments({
      reminderSentAt: { $gte: todayStart, $lte: todayEnd }
    });

    // Total reminders sent (all time)
    const totalSent = await Loan.countDocuments({ reminderSent: true });

    // Overdue loans
    const overdue = await Loan.countDocuments({
      dueDate: { $lt: today },
      reminderSent: false
    });

    // Overdue with reminders sent
    const overdueReminded = await Loan.countDocuments({
      dueDate: { $lt: today },
      reminderSent: true
    });

    // Monthly trend (last 30 days)
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);

    const monthlyTrend = await Loan.aggregate([
      {
        $match: {
          reminderSentAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$reminderSentAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        upcoming,
        sentToday,
        totalSent,
        overdue,
        overdueReminded,
        monthlyTrend
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Get ALL upcoming reminders (any future loan without reminder sent)
router.get('/upcoming', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Find ALL future loans that haven't received reminders
    const loans = await Loan.find({
      dueDate: { $gte: today }, // All future dates (including today)
      reminderSent: false
    }).sort({ dueDate: 1 }); // Sort by due date (soonest first)

    // Calculate days remaining for each loan
    const loansWithDaysLeft = loans.map(loan => {
      const daysLeft = Math.ceil((loan.dueDate - today) / (1000 * 60 * 60 * 24));
      return {
        ...loan.toObject(),
        daysLeft
      };
    });

    console.log(`Found ${loans.length} upcoming loans`); // Debug log
    
    res.json({
      success: true,
      data: loansWithDaysLeft
    });
  } catch (error) {
    console.error('Error fetching upcoming reminders:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Get sent history
router.get('/sent-history', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = { reminderSent: true };

    if (startDate || endDate) {
      query.reminderSentAt = {};
      if (startDate) query.reminderSentAt.$gte = new Date(startDate);
      if (endDate) query.reminderSentAt.$lte = new Date(endDate);
    }

    const loans = await Loan.find(query)
      .sort({ reminderSentAt: -1 })
      .limit(50);

    res.json({
      success: true,
      data: loans
    });
  } catch (error) {
    console.error('Error fetching sent history:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Get ALL overdue loans (with or without reminders)
router.get('/overdue', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Show ALL overdue loans, regardless of reminderSent status
    const loans = await Loan.find({
      dueDate: { $lt: today }  // Only filter by due date, not reminder status
    }).sort({ dueDate: 1 });

    // Calculate days overdue for each loan
    const loansWithDaysOverdue = loans.map(loan => {
      const daysOverdue = Math.ceil((today - loan.dueDate) / (1000 * 60 * 60 * 24));
      return {
        ...loan.toObject(),
        daysOverdue
      };
    });

    console.log(`Found ${loans.length} overdue loans`); // Debug log
    
    res.json({
      success: true,
      data: loansWithDaysOverdue
    });
  } catch (error) {
    console.error('Error fetching overdue loans:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Manually trigger reminder for a specific loan
router.post('/:id/send-reminder', async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    
    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    const emailSent = await sendReminderEmail(loan);
    
    if (emailSent) {
      loan.reminderSent = true;
      loan.reminderSentAt = new Date();
      await loan.save();
      
      res.json({ 
        success: true, 
        message: 'Reminder sent successfully',
        data: loan
      });
    } else {
      res.status(500).json({ success: false, error: 'Failed to send email' });
    }
  } catch (error) {
    console.error('Error sending manual reminder:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Update loan
router.put('/:id', loanValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const loan = await Loan.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    res.json({
      success: true,
      data: loan
    });
  } catch (error) {
    console.error('Error updating loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Delete loan
router.delete('/:id', async (req, res) => {
  try {
    const loan = await Loan.findByIdAndDelete(req.params.id);
    
    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    res.json({
      success: true,
      message: 'Loan deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;