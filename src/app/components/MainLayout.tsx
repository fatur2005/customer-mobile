import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { Home, CalendarCheck, User } from "lucide-react";

export function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { icon: Home, label: 'Home', path: '/home' },
    { icon: CalendarCheck, label: 'Bookings', path: '/home/bookings' },
    { icon: User, label: 'Profile', path: '/home/profile' },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col relative pb-20">
      <main className="flex-1 overflow-x-hidden overflow-y-auto">
        <Outlet />
      </main>

      {/* Glassmorphism Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-50 glass-nav pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
        <div className="flex items-center justify-around px-2 pt-3 pb-5 max-w-md mx-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || 
                             (item.path === '/home' && location.pathname === '/home/');
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex flex-col items-center gap-1.5 w-20 active-scale"
              >
                <div className={`p-2 rounded-2xl transition-all duration-300 ${
                  isActive ? 'bg-primary/10 text-primary shadow-sm' : 'text-gray-400 hover:text-gray-600'
                }`}>
                  <Icon size={isActive ? 24 : 22} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className={`text-[10px] font-semibold transition-colors duration-300 ${
                  isActive ? 'text-primary' : 'text-gray-400'
                }`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
