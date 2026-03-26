import { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { Mail, CheckCircle, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

const SentHistory = () => {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchSentHistory();
  }, []);

  const fetchSentHistory = async (filters = {}) => {
    try {
      setLoading(true);
      const params = new URLSearchParams(filters).toString();
      const response = await axios.get(`${API_URL}/loans/sent-history?${params}`);
      
      if (response.data.success) {
        setLoans(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching sent history:', error);
      toast.error('Failed to load sent history');
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e) => {
    e.preventDefault();
    fetchSentHistory(dateRange);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Sent Reminder History</h1>

      {/* Filter Form */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <form onSubmit={handleFilter} className="flex gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary">
            Apply Filters
          </button>
          <button
            type="button"
            onClick={() => {
              setDateRange({ startDate: '', endDate: '' });
              fetchSentHistory();
            }}
            className="btn-secondary"
          >
            Clear
          </button>
        </form>
      </div>

      {/* Results */}
      {loans.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Mail className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No Sent Reminders
          </h3>
          <p className="text-gray-500">
            No reminders have been sent in this period
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-6">Email</th>
                <th className="text-left py-3 px-6">Due Date</th>
                <th className="text-left py-3 px-6">Sent Date</th>
                <th className="text-left py-3 px-6">Status</th>
                <th className="text-left py-3 px-6">Borrower</th>
                <th className="text-left py-3 px-6">Amount</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan._id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-6">{loan.email}</td>
                  <td className="py-3 px-6">
                    {format(new Date(loan.dueDate), 'PPP')}
                  </td>
                  <td className="py-3 px-6">
                    {loan.reminderSentAt && (
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                        {format(new Date(loan.reminderSentAt), 'PPP')}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-6">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      loan.status === 'reminded' ? 'bg-green-100 text-green-800' :
                      loan.status === 'overdue_reminded' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {loan.status}
                    </span>
                  </td>
                  <td className="py-3 px-6">
                    {loan.borrowerName || '-'}
                  </td>
                  <td className="py-3 px-6">
                    {loan.loanAmount ? `$${loan.loanAmount}` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SentHistory;