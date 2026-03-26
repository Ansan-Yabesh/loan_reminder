import { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { Calendar, Mail, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

const UpcomingReminders = () => {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'urgent', 'normal'

  useEffect(() => {
    fetchUpcomingLoans();
  }, []);

  const fetchUpcomingLoans = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/loans/upcoming`);
      
      if (response.data.success) {
        setLoans(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching upcoming loans:', error);
      toast.error('Failed to load upcoming reminders');
    } finally {
      setLoading(false);
    }
  };

  const sendManualReminder = async (loanId) => {
    try {
      const response = await axios.post(`${API_URL}/loans/${loanId}/send-reminder`);
      
      if (response.data.success) {
        toast.success('Reminder sent successfully!');
        fetchUpcomingLoans(); // Refresh the list
      }
    } catch (error) {
      console.error('Error sending reminder:', error);
      toast.error('Failed to send reminder');
    }
  };

  const getDaysLeftColor = (days) => {
    if (days === 0) return 'text-red-600';
    if (days <= 2) return 'text-orange-600';
    if (days <= 3) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getUrgencyBadge = (daysLeft) => {
    if (daysLeft < 0) {
      return <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium">Overdue</span>;
    }
    if (daysLeft === 0) {
      return <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium">Due Today</span>;
    }
    if (daysLeft <= 3) {
      return <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-medium">Urgent</span>;
    }
    if (daysLeft <= 7) {
      return <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">Soon</span>;
    }
    return <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">Upcoming</span>;
  };

  const getStatusIcon = (daysLeft) => {
    if (daysLeft <= 0) return <AlertCircle className="w-4 h-4 text-red-500" />;
    if (daysLeft <= 3) return <Clock className="w-4 h-4 text-orange-500" />;
    return <Calendar className="w-4 h-4 text-green-500" />;
  };

  // Filter loans based on selected filter
  const filteredLoans = loans.filter(loan => {
    if (filter === 'all') return true;
    if (filter === 'urgent') return loan.daysLeft <= 3;
    if (filter === 'normal') return loan.daysLeft > 3;
    return true;
  });

  // Calculate stats
  const urgentCount = loans.filter(loan => loan.daysLeft <= 3).length;
  const normalCount = loans.filter(loan => loan.daysLeft > 3).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Upcoming Reminders</h1>
          <p className="text-gray-600 mt-1">
            All loans that haven't received reminders yet
          </p>
        </div>
        
        {/* Stats Cards */}
        <div className="flex gap-3">
          <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-2">
            <p className="text-sm text-orange-600 font-medium">Urgent (≤3 days)</p>
            <p className="text-2xl font-bold text-orange-700">{urgentCount}</p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2">
            <p className="text-sm text-green-600 font-medium">Normal (&gt;3 days)</p>
            <p className="text-2xl font-bold text-green-700">{normalCount}</p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
            <p className="text-sm text-blue-600 font-medium">Total</p>
            <p className="text-2xl font-bold text-blue-700">{loans.length}</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4">
          <button
            onClick={() => setFilter('all')}
            className={`pb-2 px-1 ${
              filter === 'all'
                ? 'border-b-2 border-blue-600 text-blue-600 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            All Loans
          </button>
          <button
            onClick={() => setFilter('urgent')}
            className={`pb-2 px-1 ${
              filter === 'urgent'
                ? 'border-b-2 border-orange-600 text-orange-600 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Urgent {urgentCount > 0 && `(${urgentCount})`}
          </button>
          <button
            onClick={() => setFilter('normal')}
            className={`pb-2 px-1 ${
              filter === 'normal'
                ? 'border-b-2 border-green-600 text-green-600 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Normal {normalCount > 0 && `(${normalCount})`}
          </button>
        </nav>
      </div>

      {/* Loans Table */}
      {filteredLoans.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No {filter !== 'all' ? filter : ''} Upcoming Reminders
          </h3>
          <p className="text-gray-500">
            {filter === 'urgent' 
              ? 'No urgent loans found. All loans are more than 3 days away.'
              : filter === 'normal'
              ? 'No normal loans found. All upcoming loans are urgent.'
              : 'All loans are up to date with reminders'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-6">Status</th>
                <th className="text-left py-3 px-6">Email</th>
                <th className="text-left py-3 px-6">Borrower</th>
                <th className="text-left py-3 px-6">Due Date</th>
                <th className="text-left py-3 px-6">Days Left</th>
                <th className="text-left py-3 px-6">Amount</th>
                <th className="text-left py-3 px-6">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLoans.map((loan) => {
                const daysLeft = loan.daysLeft;
                
                return (
                  <tr 
                    key={loan._id} 
                    className={`border-b hover:bg-gray-50 ${
                      daysLeft <= 3 ? 'bg-orange-50/30' : ''
                    }`}
                  >
                    <td className="py-3 px-6">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(daysLeft)}
                        {getUrgencyBadge(daysLeft)}
                      </div>
                    </td>
                    <td className="py-3 px-6 font-medium">{loan.email}</td>
                    <td className="py-3 px-6">{loan.borrowerName || '-'}</td>
                    <td className="py-3 px-6">
                      {format(new Date(loan.dueDate), 'PPP')}
                    </td>
                    <td className="py-3 px-6">
                      <div className={`flex items-center font-medium ${getDaysLeftColor(daysLeft)}`}>
                        <Clock className="w-4 h-4 mr-1" />
                        {daysLeft === 0 ? (
                          <span>Due Today</span>
                        ) : daysLeft < 0 ? (
                          <span>Overdue ({Math.abs(daysLeft)} days)</span>
                        ) : (
                          <span>{daysLeft} day{daysLeft > 1 ? 's' : ''}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-6">
                      {loan.loanAmount ? `$${loan.loanAmount.toLocaleString()}` : '-'}
                    </td>
                    <td className="py-3 px-6">
                      <button
                        onClick={() => sendManualReminder(loan._id)}
                        className="btn-primary text-sm py-2 px-4 flex items-center gap-2"
                      >
                        <Mail className="w-4 h-4" />
                        Send Now
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Summary Footer */}
          <div className="bg-gray-50 px-6 py-3 border-t">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                  <span>Urgent</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                  <span>Normal</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                <span>Total {loans.length} upcoming loans</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpcomingReminders;