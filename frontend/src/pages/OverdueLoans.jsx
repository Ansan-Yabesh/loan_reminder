import { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { AlertTriangle, Mail, Clock, DollarSign, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

const OverdueLoans = () => {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'unreminded', 'reminded'

  useEffect(() => {
    fetchOverdueLoans();
  }, []);

  const fetchOverdueLoans = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/loans/overdue`);
      
      if (response.data.success) {
        setLoans(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching overdue loans:', error);
      toast.error('Failed to load overdue loans');
    } finally {
      setLoading(false);
    }
  };

  const sendOverdueReminder = async (loanId) => {
    try {
      const response = await axios.post(`${API_URL}/loans/${loanId}/send-reminder`);
      
      if (response.data.success) {
        toast.success('Overdue reminder sent successfully!');
        fetchOverdueLoans(); // Refresh the list
      }
    } catch (error) {
      console.error('Error sending reminder:', error);
      toast.error('Failed to send reminder');
    }
  };

  const getStatusBadge = (loan) => {
    if (loan.reminderSent) {
      return (
        <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
          <CheckCircle className="w-3 h-3" />
          Reminded
        </span>
      );
    } else {
      return (
        <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
          <XCircle className="w-3 h-3" />
          No Reminder
        </span>
      );
    }
  };

  // Filter loans based on selection
  const filteredLoans = loans.filter(loan => {
    if (filter === 'all') return true;
    if (filter === 'unreminded') return !loan.reminderSent;
    if (filter === 'reminded') return loan.reminderSent;
    return true;
  });

  // Calculate stats
  const totalOverdue = loans.length;
  const unremindedCount = loans.filter(l => !l.reminderSent).length;
  const remindedCount = loans.filter(l => l.reminderSent).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Overdue Loans</h1>
          <p className="text-gray-600 mt-1">
            Loans that have passed their due date
          </p>
        </div>
        <div className="flex gap-3">
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            <p className="text-sm text-red-600 font-medium">Total Overdue</p>
            <p className="text-2xl font-bold text-red-700">{totalOverdue}</p>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-2">
            <p className="text-sm text-orange-600 font-medium">No Reminder</p>
            <p className="text-2xl font-bold text-orange-700">{unremindedCount}</p>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2">
            <p className="text-sm text-yellow-600 font-medium">Reminded</p>
            <p className="text-2xl font-bold text-yellow-700">{remindedCount}</p>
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
            All Overdue ({totalOverdue})
          </button>
          <button
            onClick={() => setFilter('unreminded')}
            className={`pb-2 px-1 ${
              filter === 'unreminded'
                ? 'border-b-2 border-red-600 text-red-600 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            No Reminder ({unremindedCount})
          </button>
          <button
            onClick={() => setFilter('reminded')}
            className={`pb-2 px-1 ${
              filter === 'reminded'
                ? 'border-b-2 border-yellow-600 text-yellow-600 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Reminded ({remindedCount})
          </button>
        </nav>
      </div>

      {/* Loans Table */}
      {filteredLoans.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <AlertTriangle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No {filter !== 'all' ? filter : ''} Overdue Loans
          </h3>
          <p className="text-gray-500">
            {filter === 'unreminded' 
              ? 'All overdue loans have been reminded!'
              : filter === 'reminded'
              ? 'No reminded overdue loans found'
              : 'All loans are up to date. Great job!'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-red-50">
              <tr>
                <th className="text-left py-3 px-6">Status</th>
                <th className="text-left py-3 px-6">Email</th>
                <th className="text-left py-3 px-6">Borrower</th>
                <th className="text-left py-3 px-6">Due Date</th>
                <th className="text-left py-3 px-6">Days Overdue</th>
                <th className="text-left py-3 px-6">Amount</th>
                <th className="text-left py-3 px-6">Last Reminder</th>
                <th className="text-left py-3 px-6">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLoans.map((loan) => (
                <tr 
                  key={loan._id} 
                  className={`border-b hover:bg-gray-50 ${
                    !loan.reminderSent ? 'bg-red-50/30' : ''
                  }`}
                >
                  <td className="py-3 px-6">
                    {getStatusBadge(loan)}
                  </td>
                  <td className="py-3 px-6 font-medium">{loan.email}</td>
                  <td className="py-3 px-6">{loan.borrowerName || '-'}</td>
                  <td className="py-3 px-6">
                    {format(new Date(loan.dueDate), 'PPP')}
                  </td>
                  <td className="py-3 px-6">
                    <div className="flex items-center text-red-600 font-semibold">
                      <Clock className="w-4 h-4 mr-1" />
                      {loan.daysOverdue} day{loan.daysOverdue > 1 ? 's' : ''}
                    </div>
                  </td>
                  <td className="py-3 px-6">
                    {loan.loanAmount ? `$${loan.loanAmount.toLocaleString()}` : '-'}
                  </td>
                  <td className="py-3 px-6">
                    {loan.reminderSentAt ? (
                      <span className="text-sm text-gray-600">
                        {format(new Date(loan.reminderSentAt), 'MMM dd, yyyy')}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">Not sent</span>
                    )}
                  </td>
                  <td className="py-3 px-6">
                    <button
                      onClick={() => sendOverdueReminder(loan._id)}
                      disabled={loan.reminderSent}
                      className={`text-sm py-2 px-4 rounded-lg flex items-center gap-2 ${
                        loan.reminderSent 
                          ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                          : 'bg-red-600 text-white hover:bg-red-700'
                      }`}
                    >
                      <Mail className="w-4 h-4" />
                      {loan.reminderSent ? 'Already Sent' : 'Send Reminder'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Summary Footer */}
          {loans.length > 0 && (
            <div className="bg-gray-50 px-6 py-3 border-t">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                    <span>No Reminder ({unremindedCount})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                    <span>Reminded ({remindedCount})</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Total {totalOverdue} overdue loans</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OverdueLoans;