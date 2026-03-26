import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Dashboard from './pages/Dashboard';
import CreateLoan from './pages/CreateLoan';
import UpcomingReminders from './pages/UpcomingReminders';
import SentHistory from './pages/SentHistory';
import OverdueLoans from './pages/OverdueLoans';
import Layout from './components/Layout';

function App() {
  return (
    <Router>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="create" element={<CreateLoan />} />
          <Route path="upcoming" element={<UpcomingReminders />} />
          <Route path="history" element={<SentHistory />} />
          <Route path="overdue" element={<OverdueLoans />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;