const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  dueDate: {
    type: Date,
    required: true
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  reminderSentAt: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['upcoming', 'reminded', 'overdue', 'overdue_reminded'],
    default: 'upcoming'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    default: ''
  },
  loanAmount: {
    type: Number,
    default: null
  },
  borrowerName: {
    type: String,
    default: ''
  }
});

// Update status before saving
loanSchema.pre('save', function(next) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (this.dueDate < today) {
    this.status = this.reminderSent ? 'overdue_reminded' : 'overdue';
  } else if (this.reminderSent) {
    this.status = 'reminded';
  } else {
    this.status = 'upcoming';
  }
  
  next();
});

module.exports = mongoose.model('Loan', loanSchema);