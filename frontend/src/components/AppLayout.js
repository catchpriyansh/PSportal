import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  House, GraduationCap, Flask, Briefcase, Wallet,
  UsersThree, SignOut, List, Globe, CalendarBlank
} from '@phosphor-icons/react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: House, roles: ['admin', 'ta', 'student'] },
  { to: '/teaching', label: 'Teaching', icon: GraduationCap, roles: ['admin', 'ta', 'student'] },
  { to: '/research', label: 'Research', icon: Flask, roles: ['admin', 'student'] },
  { to: '/consultancy', label: 'Consultancy', icon: Briefcase, roles: ['admin'] },
  { to: '/budget', label: 'Budget', icon: Wallet, roles: ['admin'] },
  { to: '/calendar', label: 'Calendar', icon: CalendarBlank, roles: ['admin', 'ta'] },
  { to: '/content', label: 'Website', icon: Globe, roles: ['admin'] },
  { to: '/users', label: 'Users', icon: UsersThree, roles: ['admin'] },
];

const AppLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const filteredNav = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-60 bg-white border-r border-slate-200 transform transition-transform duration-200 lg:translate-x-0 lg:static lg:inset-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="p-5 border-b border-slate-200">
            <a href="/dashboard" className="block" data-testid="app-logo">
              <img src="https://customer-assets.emergentagent.com/job_research-teach/artifacts/o2tn65l6_Untitled-6.png" alt="Professor Stack" className="h-10 w-auto" />
            </a>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {filteredNav.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                data-testid={`nav-${item.label.toLowerCase()}`}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-sm transition-all duration-200 ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                <item.icon size={18} weight="bold" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-200">
            <div className="mb-3">
              <p className="text-sm font-medium truncate" data-testid="sidebar-user-name">{user?.name}</p>
              <p className="text-xs text-slate-500 capitalize" data-testid="sidebar-user-role">{user?.role}</p>
            </div>
            <Button variant="outline" size="sm" className="w-full" onClick={handleLogout} data-testid="sidebar-logout-button">
              <SignOut size={16} className="mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30 lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(true)} data-testid="mobile-menu-button">
              <List size={24} />
            </Button>
            <a href="/dashboard"><img src="https://customer-assets.emergentagent.com/job_research-teach/artifacts/o2tn65l6_Untitled-6.png" alt="Logo" className="h-8 w-auto" /></a>
            <div className="w-10" />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
