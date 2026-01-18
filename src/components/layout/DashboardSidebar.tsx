import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  Truck, 
  BarChart3, 
  LogOut, 
  Settings,
  ClipboardList
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { Button } from '@/components/ui/button';

interface NavItem {
  icon: React.ElementType;
  label: string;
  href: string;
  roles: string[];
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard', roles: ['admin', 'staff', 'courier'] },
  { icon: Package, label: 'Pengiriman', href: '/dashboard/shipments', roles: ['admin', 'staff'] },
  { icon: ClipboardList, label: 'Tugas Saya', href: '/dashboard/my-tasks', roles: ['courier'] },
  { icon: Users, label: 'Manajemen User', href: '/dashboard/users', roles: ['admin'] },
  { icon: Truck, label: 'Kurir', href: '/dashboard/couriers', roles: ['admin', 'staff'] },
  { icon: BarChart3, label: 'Statistik', href: '/dashboard/statistics', roles: ['admin'] },
  { icon: Settings, label: 'Pengaturan', href: '/dashboard/settings', roles: ['admin', 'staff', 'courier'] },
];

export function DashboardSidebar() {
  const location = useLocation();
  const { role, signOut, user } = useAuth();
  const { appName, logoUrl } = useAppSettings();

  const filteredNavItems = navItems.filter(item => 
    role && item.roles.includes(role)
  );

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-sidebar">
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
        {logoUrl ? (
          <img 
            src={logoUrl} 
            alt={appName} 
            className="h-8 w-8 rounded-lg object-contain"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary">
            <Package className="h-5 w-5 text-sidebar-primary-foreground" />
          </div>
        )}
        <span className="text-lg font-bold text-sidebar-foreground">{appName}</span>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {filteredNavItems.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 px-3">
          <p className="text-sm font-medium text-sidebar-foreground">{user?.email}</p>
          <p className="text-xs capitalize text-muted-foreground">{role}</p>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent/50"
          onClick={signOut}
        >
          <LogOut className="h-5 w-5" />
          Keluar
        </Button>
      </div>
    </aside>
  );
}
