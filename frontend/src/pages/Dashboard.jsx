import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Calendar,
  Mail,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  Clock,
  DollarSign,
  Users,
  Bell,
  ArrowRight,
  AlertTriangle,
  BarChart3,
  PieChart as PieChartIcon
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    upcoming: 0,
    urgent: 0,
    sentToday: 0,
    totalSent: 0,
    overdue: 0,
    overdueReminded: 0,
    monthlyTrend: [],
    totalLoans: 0,
    totalAmount: 0
  });
  const [recentLoans, setRecentLoans] = useState([]);
  const [upcomingLoans, setUpcomingLoans] = useState([]);
  const [amountRanges, setAmountRanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('week');

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all required data in parallel
      const [statsRes, recentRes, upcomingRes, allLoansRes] = await Promise.all([
        axios.get(`${API_URL}/loans/stats`),
        axios.get(`${API_URL}/loans?limit=5&sort=createdAt`),
        axios.get(`${API_URL}/loans/upcoming`),
        axios.get(`${API_URL}/loans?limit=1000`) // Get all loans for amount distribution
      ]);

      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }

      if (recentRes.data.success) {
        setRecentLoans(recentRes.data.data || []);
      }

      if (upcomingRes.data.success) {
        const upcomingData = upcomingRes.data.data || [];
        setUpcomingLoans(upcomingData);

        // Calculate urgent count (≤3 days)
        const urgentCount = upcomingData.filter(
          loan => loan.daysLeft <= 3 && loan.daysLeft >= 0
        ).length;

        setStats(prev => ({
          ...prev,
          urgent: urgentCount,
          upcoming: upcomingData.length
        }));
      }

      // Calculate amount ranges from actual loan data
      if (allLoansRes.data.success) {
        const loans = allLoansRes.data.data || [];
        
        // Initialize counters
        const ranges = {
          '0-1k': 0,
          '1k-5k': 0,
          '5k-10k': 0,
          '10k-50k': 0,
          '50k+': 0
        };

        // Count loans in each range
        loans.forEach(loan => {
          const amount = loan.loanAmount || 0;
          if (amount <= 1000) ranges['0-1k']++;
          else if (amount <= 5000) ranges['1k-5k']++;
          else if (amount <= 10000) ranges['5k-10k']++;
          else if (amount <= 50000) ranges['10k-50k']++;
          else ranges['50k+']++;
        });

        // Format for chart
        const calculatedRanges = [
          { range: '$0-1k', count: ranges['0-1k'] },
          { range: '$1k-5k', count: ranges['1k-5k'] },
          { range: '$5k-10k', count: ranges['5k-10k'] },
          { range: '$10k-50k', count: ranges['10k-50k'] },
          { range: '$50k+', count: ranges['50k+'] }
        ];

        setAmountRanges(calculatedRanges);

        // Calculate total loan amount
        const totalAmount = loans.reduce(
          (sum, loan) => sum + (loan.loanAmount || 0), 0
        );
        setStats(prev => ({
          ...prev,
          totalLoans: allLoansRes.data.pagination?.total || loans.length,
          totalAmount
        }));
      }

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleSendReminder = async (loanId) => {
    try {
      const response = await axios.post(`${API_URL}/loans/${loanId}/send-reminder`);

      if (response.data.success) {
        toast.success('Reminder sent successfully!');
        fetchDashboardData(); // Refresh data
      }
    } catch (error) {
      console.error('Error sending reminder:', error);
      toast.error('Failed to send reminder');
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, bgColor, subtitle, trend }) => (
    <div className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className={`${bgColor} p-3 rounded-lg`}>
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
        {trend && (
          <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
            +{trend}%
          </span>
        )}
      </div>
      <div>
        <p className="text-gray-500 text-sm mb-1">{title}</p>
        <p className="text-3xl font-bold">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
    </div>
  );

  const QuickActionCard = ({ title, icon: Icon, color, bgColor, link, count, subtitle }) => (
    <Link
      to={link}
      className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-all hover:scale-105 cursor-pointer"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`${bgColor} p-2 rounded-lg`}>
            <Icon className={`w-5 h-5 ${color}`} />
          </div>
          <div>
            <p className="font-medium text-gray-700">{title}</p>
            {count !== undefined && (
              <p className="text-sm text-gray-500">{count} {typeof count === 'number' ? 'items' : ''}</p>
            )}
            {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-gray-400" />
      </div>
    </Link>
  );

  const getStatusBadge = (loan) => {
    const daysLeft = loan.daysLeft;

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

  // Prepare chart data with safe values
  const pieData = [
    { name: 'Urgent (≤3 days)', value: stats.urgent || 0, color: '#F97316' },
    { name: 'Normal (>3 days)', value: Math.max(0, (stats.upcoming || 0) - (stats.urgent || 0)), color: '#22C55E' },
    { name: 'Overdue', value: stats.overdue || 0, color: '#EF4444' }
  ].filter(item => item.value > 0);

  const statusDistribution = [
    { name: 'Sent', value: stats.totalSent || 0, color: '#3B82F6' },
    { name: 'Pending', value: stats.upcoming || 0, color: '#F97316' },
    { name: 'Overdue', value: stats.overdue || 0, color: '#EF4444' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Dashboard
          </h1>
          <p className="text-gray-600 mt-2">
            Welcome back! Here's what's happening with your loans today.
          </p>
        </div>
        <Link
          to="/create"
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-lg hover:shadow-xl"
        >
          <Bell className="w-5 h-5" />
          Add New Loan
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Loans"
          value={stats.totalLoans || 0}
          icon={Users}
          color="text-blue-600"
          bgColor="bg-blue-100"
          subtitle="Active loans"
        />

        <StatCard
          title="Urgent Reminders"
          value={stats.urgent || 0}
          icon={AlertTriangle}
          color="text-orange-600"
          bgColor="bg-orange-100"
          subtitle="Due in ≤3 days"
        />

        <StatCard
          title="Success Rate"
          value={`${Math.round((stats.totalSent / (stats.totalLoans || 1)) * 100)}%`}
          icon={CheckCircle}
          color="text-green-600"
          bgColor="bg-green-100"
          subtitle={`${stats.totalSent || 0} reminders sent`}
        />

        <StatCard
          title="Sent Today"
          value={stats.sentToday || 0}
          icon={Mail}
          color="text-purple-600"
          bgColor="bg-purple-100"
          subtitle="Last 24 hours"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <QuickActionCard
          title="Upcoming"
          icon={Calendar}
          color="text-blue-600"
          bgColor="bg-blue-100"
          link="/upcoming"
          count={stats.upcoming || 0}
        />
        <QuickActionCard
          title="Urgent"
          icon={AlertCircle}
          color="text-orange-600"
          bgColor="bg-orange-100"
          link="/upcoming?filter=urgent"
          count={stats.urgent || 0}
        />
        <QuickActionCard
          title="History"
          icon={CheckCircle}
          color="text-green-600"
          bgColor="bg-green-100"
          link="/history"
          count={stats.totalSent || 0}
        />
        <QuickActionCard
          title="Due Today"
          icon={Clock}
          color="text-red-600"
          bgColor="bg-red-100"
          link="/upcoming"
          count={upcomingLoans.filter(l => l.daysLeft === 0).length || 0}
          subtitle="Immediate action"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pie Chart - Loan Status */}
        <div className="bg-white rounded-xl shadow-md p-6 col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Loan Status</h2>
            <PieChartIcon className="w-5 h-5 text-gray-400" />
          </div>
          <div className="h-64">
            {statusDistribution.some(item => item.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Loan Amount Distribution - Now with REAL data */}
        <div className="bg-white rounded-xl shadow-md p-6 col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Loan Amount Distribution</h2>
            <DollarSign className="w-5 h-5 text-gray-400" />
          </div>
          {amountRanges.some(item => item.count > 0) ? (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={amountRanges}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="range" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#10B981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Summary Stats */}
              <div className="grid grid-cols-5 gap-2 mt-4 text-center text-xs">
                {amountRanges.map((range, index) => (
                  <div key={index} className="bg-gray-50 p-2 rounded">
                    <p className="font-semibold text-gray-700">{range.range}</p>
                    <p className="text-gray-600">{range.count} loans</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">
              No loan amount data available
            </div>
          )}
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Urgent Reminders Section */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-orange-500" />
              Urgent Reminders (≤3 days)
            </h2>
            <Link to="/upcoming" className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {upcomingLoans.filter(l => l.daysLeft <= 3).length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
              <p>No urgent reminders!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingLoans
                .filter(l => l.daysLeft <= 3)
                .slice(0, 5)
                .map((loan) => (
                  <div key={loan._id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                    <div>
                      <p className="font-medium">{loan.borrowerName || loan.email}</p>
                      <p className="text-sm text-gray-600">
                        Due: {loan.dueDate ? format(new Date(loan.dueDate), 'MMM dd, yyyy') : 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-orange-600">
                        {loan.daysLeft === 0 ? 'Today' : `${loan.daysLeft} days`}
                      </span>
                      <button
                        onClick={() => handleSendReminder(loan._id)}
                        className="bg-orange-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-orange-700"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Recent Activity
            </h2>
            <Link to="/history" className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {recentLoans.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Mail className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentLoans.map((loan) => (
                <div key={loan._id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-full ${loan.reminderSent ? 'bg-green-100' : 'bg-yellow-100'
                      }`}>
                      {loan.reminderSent ? (
                        <Mail className="w-4 h-4 text-green-600" />
                      ) : (
                        <Clock className="w-4 h-4 text-yellow-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{loan.email}</p>
                      <p className="text-sm text-gray-500">
                        {loan.reminderSent
                          ? `Reminder sent ${loan.reminderSentAt ? format(new Date(loan.reminderSentAt), 'MMM dd') : ''}`
                          : `Created ${loan.createdAt ? format(new Date(loan.createdAt), 'MMM dd') : ''}`
                        }
                      </p>
                    </div>
                  </div>
                  {loan.dueDate && getStatusBadge({ 
                    ...loan, 
                    daysLeft: differenceInDays(new Date(loan.dueDate), new Date()) 
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* All Upcoming Loans Table */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-purple-500" />
            All Upcoming Loans
          </h2>
          <div className="flex gap-2">
            <select
              className="text-sm border rounded-lg px-3 py-2"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Borrower</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Email</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Due Date</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Days Left</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Amount</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {upcomingLoans.slice(0, 8).map((loan) => (
                <tr key={loan._id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">{getStatusBadge(loan)}</td>
                  <td className="py-3 px-4 font-medium">{loan.borrowerName || '-'}</td>
                  <td className="py-3 px-4">{loan.email}</td>
                  <td className="py-3 px-4">{loan.dueDate ? format(new Date(loan.dueDate), 'MMM dd, yyyy') : 'N/A'}</td>
                  <td className="py-3 px-4">
                    <span className={loan.daysLeft <= 3 ? 'text-orange-600 font-semibold' : 'text-gray-600'}>
                      {loan.daysLeft} days
                    </span>
                  </td>
                  <td className="py-3 px-4">${loan.loanAmount?.toLocaleString() || '-'}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => handleSendReminder(loan._id)}
                      className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-700"
                    >
                      Send
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {upcomingLoans.length > 8 && (
          <div className="text-center mt-4">
            <Link to="/upcoming" className="text-blue-600 hover:text-blue-800 text-sm">
              View all {upcomingLoans.length} upcoming loans →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;