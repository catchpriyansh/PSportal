import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Users, Flask, Briefcase, Wallet, Article, ChartBar, Student } from '@phosphor-icons/react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  const fetchStats = useCallback(() => {
    axios.get(`${API}/dashboard/stats`, { withCredentials: true })
      .then(r => setStats(r.data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const cards = [
    { label: 'Classes', value: stats?.total_classes || 0, icon: GraduationCap, color: 'text-blue-600', to: '/teaching' },
    { label: 'Students', value: stats?.total_students || 0, icon: Users, color: 'text-emerald-600', to: '/teaching' },
    { label: 'Grants', value: stats?.total_grants || 0, icon: Flask, color: 'text-violet-600', to: '/research' },
    { label: 'Active Grants', value: stats?.active_grants || 0, icon: ChartBar, color: 'text-amber-600', to: '/research' },
    { label: 'Consultancy Projects', value: stats?.total_consultancy || 0, icon: Briefcase, color: 'text-rose-600', to: '/consultancy' },
    { label: 'Publications', value: stats?.total_publications || 0, icon: Article, color: 'text-teal-600', to: '/research' },
    { label: 'Research Students', value: stats?.research_students || 0, icon: Student, color: 'text-indigo-600', to: '/research' },
    { label: 'Budget Balance', value: stats ? `${(stats.total_budget - stats.total_spent).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}` : '-', icon: Wallet, color: 'text-green-700', to: '/budget' },
  ];

  const visibleCards = user?.role === 'admin'
    ? cards
    : cards.filter(c => ['Classes', 'Students'].includes(c.label));

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="dashboard-heading">
          Dashboard
        </h2>
        <p className="text-slate-500">Welcome back, {user?.name}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {visibleCards.map((c) => (
          <Card
            key={c.label}
            className="border-slate-200 rounded-sm cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
            onClick={() => navigate(c.to)}
            data-testid={`stat-card-${c.label.toLowerCase().replace(/\s/g, '-')}`}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-500 uppercase tracking-wider">{c.label}</CardTitle>
              <c.icon size={18} weight="bold" className={c.color} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
