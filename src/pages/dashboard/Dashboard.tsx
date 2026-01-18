import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, Truck, Users, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

interface Stats {
  totalShipments: number;
  pendingShipments: number;
  inTransitShipments: number;
  deliveredShipments: number;
  totalUsers: number;
  totalCouriers: number;
}

export default function Dashboard() {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalShipments: 0,
    pendingShipments: 0,
    inTransitShipments: 0,
    deliveredShipments: 0,
    totalUsers: 0,
    totalCouriers: 0,
  });
  const [myTasks, setMyTasks] = useState<number>(0);

  useEffect(() => {
    if (role === 'courier') {
      fetchCourierTasks();
    } else {
      fetchStats();
    }
  }, [role, user]);

  const fetchStats = async () => {
    // Fetch shipment counts
    const { data: shipments } = await supabase
      .from('shipments')
      .select('status');

    if (shipments) {
      setStats(prev => ({
        ...prev,
        totalShipments: shipments.length,
        pendingShipments: shipments.filter(s => s.status === 'pending').length,
        inTransitShipments: shipments.filter(s => ['picked_up', 'in_transit', 'out_for_delivery'].includes(s.status)).length,
        deliveredShipments: shipments.filter(s => s.status === 'delivered').length,
      }));
    }

    if (role === 'admin') {
      // Fetch user counts
      const { data: roles } = await supabase
        .from('user_roles')
        .select('role');

      if (roles) {
        setStats(prev => ({
          ...prev,
          totalUsers: roles.length,
          totalCouriers: roles.filter(r => r.role === 'courier').length,
        }));
      }
    }
  };

  const fetchCourierTasks = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('shipments')
      .select('id')
      .eq('courier_id', user.id)
      .neq('status', 'delivered');

    setMyTasks(data?.length || 0);
  };

  const statCards = role === 'courier' ? [
    {
      title: 'Tugas Aktif',
      value: myTasks,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
  ] : [
    {
      title: 'Total Pengiriman',
      value: stats.totalShipments,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Menunggu Pickup',
      value: stats.pendingShipments,
      icon: Clock,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
    },
    {
      title: 'Dalam Pengiriman',
      value: stats.inTransitShipments,
      icon: Truck,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Terkirim',
      value: stats.deliveredShipments,
      icon: CheckCircle2,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    ...(role === 'admin' ? [
      {
        title: 'Total User',
        value: stats.totalUsers,
        icon: Users,
        color: 'text-purple-600',
        bgColor: 'bg-purple-100',
      },
      {
        title: 'Total Kurir',
        value: stats.totalCouriers,
        icon: Truck,
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-100',
      },
    ] : []),
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Selamat datang kembali, {user?.email}
          </p>
        </div>

        <div className={`grid gap-4 ${role === 'courier' ? 'md:grid-cols-1 max-w-sm' : 'md:grid-cols-2 lg:grid-cols-4'}`}>
          {statCards.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-lg p-2 ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {role === 'courier' && (
          <Card>
            <CardHeader>
              <CardTitle>Aksi Cepat</CardTitle>
              <CardDescription>Kelola tugas pengiriman Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <button
                onClick={() => navigate('/dashboard/my-tasks')}
                className="flex w-full items-center gap-4 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent"
              >
                <div className="rounded-lg bg-primary/10 p-3">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Lihat Tugas Saya</h3>
                  <p className="text-sm text-muted-foreground">
                    {myTasks} tugas aktif menunggu
                  </p>
                </div>
              </button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
