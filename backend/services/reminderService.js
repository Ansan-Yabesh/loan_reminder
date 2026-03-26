const nodemailer = require('nodemailer');
const Loan = require('../models/Loan');

// Email transporter configuration
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, 
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.log("SMTP Error:", error);
  } else {
    console.log("SMTP Server is ready to send messages");
  }
});

// Email template
const getEmailTemplate = (loan, daysLeft) => {
  const subject = daysLeft === 0 
    ? '⚠️ Loan Due Today'
    : daysLeft < 0
    ? '🔴 Loan Overdue'
    : `⏰ Loan Reminder: ${daysLeft} day${daysLeft > 1 ? 's' : ''} left`;

  const message = daysLeft === 0
    ? 'Your loan is due TODAY. Please make the payment as soon as possible.'
    : daysLeft < 0
    ? `Your loan was due ${Math.abs(daysLeft)} day${Math.abs(daysLeft) > 1 ? 's' : ''} ago. Please make the payment immediately to avoid penalties.`
    : `Your loan is due in ${daysLeft} day${daysLeft > 1 ? 's' : ''}. Please ensure you have sufficient funds.`;

  return {
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Loan Reminder</h2>
        
        ${loan.borrowerName ? `<p><strong>Borrower:</strong> ${loan.borrowerName}</p>` : ''}
        ${loan.loanAmount ? `<p><strong>Amount:</strong> $${loan.loanAmount.toLocaleString()}</p>` : ''}
        <p><strong>Due Date:</strong> ${new Date(loan.dueDate).toLocaleDateString()}</p>
        
        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0; font-size: 16px;">${message}</p>
        </div>
        
        ${loan.notes ? `<p><strong>Notes:</strong> ${loan.notes}</p>` : ''}
        
        <hr style="border: 1px solid #eee; margin: 20px 0;">
        
        <p style="color: #666; font-size: 12px;">
          This is an automated message from your Loan Reminder System. 
          Please do not reply to this email.
        </p>
      </div>
    `
  };
};

// Send reminder email
const sendReminderEmail = async (loan) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dueDate = new Date(loan.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    
    const daysLeft = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
    
    const emailContent = getEmailTemplate(loan, daysLeft);
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: loan.email,
      subject: emailContent.subject,
      html: emailContent.html
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${loan.email}:`, info.messageId);
    
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
};

// Check and send immediate reminder for new loans
const checkAndSendImmediateReminder = async (loan) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dueDate = new Date(loan.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    
    const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
    
    // Send immediate reminder if:
    // 1. Due date is within 3 days (including today)
    // 2. Due date is already passed (overdue)
    if (daysUntilDue <= 3 || daysUntilDue < 0) {
      console.log(`Sending immediate reminder for loan ${loan._id} (${daysUntilDue} days until due)`);
      return await sendReminderEmail(loan);
    }
    
    return false;
  } catch (error) {
    console.error('Error in immediate reminder check:', error);
    return false;
  }
};

// Check and send scheduled reminders
const checkAndSendReminders = async () => {
  try {
    console.log('Starting reminder check...');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const threeDaysFromNow = new Date(today);
    threeDaysFromNow.setDate(today.getDate() + 3);
    
    // Find loans that need reminders
    const loansToRemind = await Loan.find({
      dueDate: { $lte: threeDaysFromNow },
      reminderSent: false
    });
    
    console.log(`Found ${loansToRemind.length} loans needing reminders`);
    
    for (const loan of loansToRemind) {
      const emailSent = await sendReminderEmail(loan);
      
      if (emailSent) {
        loan.reminderSent = true;
        loan.reminderSentAt = new Date();
        await loan.save();
        console.log(`Updated loan ${loan._id} with reminder status`);
      }
    }
    
    console.log('Reminder check completed');
  } catch (error) {
    console.error('Error in scheduled reminders:', error);
  }
};

module.exports = {
  sendReminderEmail,
  checkAndSendImmediateReminder,
  checkAndSendReminders
};