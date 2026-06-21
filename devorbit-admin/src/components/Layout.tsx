import { useState, Fragment } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { path: '/portfolio', label: 'Portfolio', icon: 'work' },
  { path: '/services', label: 'Services', icon: 'settings' },
  { path: '/cards', label: 'Cards', icon: 'view_carousel' },
  { path: '/jobs', label: 'Careers', icon: 'work_outline' },
  { path: '/initiatives', label: 'Initiatives', icon: 'eco' },
  { path: '/consulting', label: 'Consulting', icon: 'lightbulb' },
  { path: '/news', label: 'News', icon: 'newspaper' },
  { path: '/call-requests', label: 'Call Requests', icon: 'phone_in_talk' },
  { path: '/emails', label: 'Mass Email', icon: 'campaign' },
  { path: '/footer', label: 'Footer', icon: 'grid_view' },
  { path: '/contacts', label: 'Messages', icon: 'mail' },
  { path: '/settings', label: 'Settings', icon: 'tune' },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-white border-r border-slate-200 flex flex-col transition-all duration-300`}>
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="DevOrbit" className="h-14 w-auto" />
            </div>
          )}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500">
            <span className="material-symbols-outlined">{sidebarOpen ? 'menu_open' : 'menu'}</span>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto scrollbar-thin">
          {navItems.map((item) => (
            <Fragment key={item.path}>
            {item.external ? (
              <a
                href={item.path}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-3 mx-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-slate-600 hover:bg-slate-50 hover:text-slate-900 ${!sidebarOpen ? 'justify-center' : ''}`}
              >
                <span className="material-symbols-outlined text-xl">{item.icon}</span>
                {sidebarOpen && <><span>{item.label}</span><span className="material-symbols-outlined text-sm ml-auto text-slate-400">open_in_new</span></>}
              </a>
            ) : (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 mx-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  } ${!sidebarOpen ? 'justify-center' : ''}`
                }
              >
                <span className="material-symbols-outlined text-xl">{item.icon}</span>
                {sidebarOpen && <span>{item.label}</span>}
              </NavLink>
            )}
            </Fragment>
          ))}
        </nav>

        {/* User */}
        <div className="p-4 border-t border-slate-200">
          <div className={`flex items-center gap-3 ${!sidebarOpen ? 'justify-center' : ''}`}>
            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-sm">
              {user?.name?.[0] || 'A'}
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
            )}
            {sidebarOpen && (
              <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors" title="Logout">
                <span className="material-symbols-outlined text-lg">logout</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}