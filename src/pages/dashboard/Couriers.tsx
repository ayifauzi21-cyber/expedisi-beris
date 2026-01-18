import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Truck } from 'lucide-react';
import { toast } from 'sonner';

interface CourierWithStats {
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  activeShipments: number;
  completedShipments: number;
}

export default function Couriers() {
  const [couriers, setCouriers] = useState<CourierWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCouriers();
  }, []);

  const fetchCouriers = async () => {
    // Fetch couriers
    const { data: courierRoles, error: rolesError } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'courier');

    if (rolesError) {
      toast.error('Gagal memuat data kurir');
      setIsLoading(false);
      return;
    }

    const courierIds = courierRoles?.map(r => r.user_id) || [];

    if (courierIds.length === 0) {
      setCouriers([]);
      setIsLoading(false);
      return;
    }

    // Fetch profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, name, email, phone')
      .in('id', courierIds);

    // Fetch shipment stats
    const { data: shipments } = await supabase
      .from('shipments')
      .select('courier_id, status')
      .in('courier_id', courierIds);

    const couriersWithStats: CourierWithStats[] = (profiles || []).map(profile => {
      const courierShipments = shipments?.filter(s => s.courier_id === profile.id) || [];
      return {
        user_id: profile.id,
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        activeShipments: courierShipments.filter(s => 
          !['delivered', 'returned'].includes(s.status)
        ).length,
        completedShipments: courierShipments.filter(s => 
          s.status === 'delivered'
        ).length,
      };
    });

    setCouriers(couriersWithStats);
    setIsLoading(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Daftar Kurir</h1>
          <p className="text-muted-foreground">Lihat semua kurir dan statistik pengiriman mereka</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Kurir Aktif
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : couriers.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                Belum ada kurir terdaftar
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telepon</TableHead>
                      <TableHead>Tugas Aktif</TableHead>
                      <TableHead>Selesai</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {couriers.map((courier) => (
                      <TableRow key={courier.user_id}>
                        <TableCell className="font-medium">{courier.name}</TableCell>
                        <TableCell>{courier.email}</TableCell>
                        <TableCell>{courier.phone || '-'}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">
                            {courier.activeShipments}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-green-500 font-mono text-white">
                            {courier.completedShipments}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
