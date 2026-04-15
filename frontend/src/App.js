import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Toaster } from '@/components/ui/sonner';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Portfolio from './pages/Portfolio';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Teaching from './pages/Teaching';
import ClassDetail from './pages/ClassDetail';
import UserManagement from './pages/UserManagement';
import Research from './pages/Research';
import Consultancy from './pages/Consultancy';
import ConsultancyDetail from './pages/ConsultancyDetail';
import Budget from './pages/Budget';
import ContentManager from './pages/ContentManager';
import CalendarView from './pages/CalendarView';
import '@/App.css';

const LayoutRoute = ({ children }) => (
  <ProtectedRoute>
    <AppLayout>{children}</AppLayout>
  </ProtectedRoute>
);

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Portfolio />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<LayoutRoute><Dashboard /></LayoutRoute>} />
          <Route path="/teaching" element={<LayoutRoute><Teaching /></LayoutRoute>} />
          <Route path="/teaching/class/:classId" element={<LayoutRoute><ClassDetail /></LayoutRoute>} />
          <Route path="/users" element={<LayoutRoute><UserManagement /></LayoutRoute>} />
          <Route path="/research" element={<LayoutRoute><Research /></LayoutRoute>} />
          <Route path="/consultancy" element={<LayoutRoute><Consultancy /></LayoutRoute>} />
          <Route path="/consultancy/:projectId" element={<LayoutRoute><ConsultancyDetail /></LayoutRoute>} />
          <Route path="/budget" element={<LayoutRoute><Budget /></LayoutRoute>} />
          <Route path="/content" element={<LayoutRoute><ContentManager /></LayoutRoute>} />
          <Route path="/calendar" element={<LayoutRoute><CalendarView /></LayoutRoute>} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </AuthProvider>
  );
}

export default App;
