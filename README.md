# Loan Reminder System

A full-stack MERN application for managing loan reminders with automated email notifications.

## Overview

Create loan records, get automatic email reminders 3 days before due date (or immediately if created within that window), and track everything through a dashboard with stats, charts, and history.

## Tech Stack

- **Frontend**: React 18 + Vite, Tailwind CSS, Recharts, React Router, Axios  
- **Backend**: Node.js, Express, MongoDB, Mongoose  
- **Email**: Nodemailer (Gmail)  
- **Scheduling**: node-cron  

## Features

- Add loans with email, due date, amount, borrower name, notes  
- Automated daily cron job (9:00 AM) sends reminders  
- Immediate reminder if loan created within 3 days of due date  
- Overdue notifications for past due loans  
- Manual reminder trigger  
- Dashboard: stats, charts, recent activity  
- Upcoming reminders (all future loans with status badges)  
- Sent history with date filters  
- Overdue loans list with reminder status  
