import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { Plus, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Shipment {
  id: string;
  resi: string;
  sender_name: string;
  sender_phone: string;
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  status: string;
  weight: number | null;
  description: string | null;
  courier_id: string | null;
  created_at: string;
}

interface Courier {
  user_id: string;
  profiles: {
    name: string;
    email: string;
  } | null;
}

const statusOptions = [
  { value: 'pending', label: 'Menunggu Pickup' },
  { value: 'picked_up', label: 'Sudah Diambil' },
  { value: 'in_transit', label: 'Dalam Perjalanan' },
  { value: 'out_for_delivery', label: 'Sedang Dikirim' },
  { value: 'delivered', label: 'Terkirim' },
  { value: 'failed', label: 'Gagal Kirim' },
  { value: 'returned', label: 'Dikembalikan' },
];

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500',
  picked_up: 'bg-blue-500',
  in_transit: 'bg-indigo-500',
  out_for_delivery: 'bg-purple-500',
  delivered: 'bg-green-500',
  failed: 'bg-red-500',
  returned: 'bg-gray-500',
};

export default function Shipments() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    senderName: '',
    senderPhone: '',
    senderAddress: '',
    receiverName: '',
    receiverPhone: '',
    receiverAddress: '',
    weight: '',
    description: '',
    courierId: '',
  });

  useEffect(() => {
    fetchShipments();
    fetchCouriers();
  }, []);

  const fetchShipments = async () => {
    const { data, error } = await supabase
      .from('shipments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Gagal memuat data pengiriman');
      return;
    }

    setShipments(data || []);
    setIsLoading(false);
  };

  const fetchCouriers = async () => {
    const { data: roles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'courier');

    if (roles && roles.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, name, email')
        .in('id', roles.map(r => r.user_id));

      const courierList: Courier[] = (profiles || []).map(p => ({
        user_id: p.id,
        profiles: { name: p.name, email: p.email }
      }));
      setCouriers(courierList);
    }
  };

  const generateResi = () => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    return `EXP${dateStr}${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);

    const { error } = await supabase.from('shipments').insert({
      resi: generateResi(),
      sender_name: formData.senderName,
      sender_phone: formData.senderPhone,
      sender_address: formData.senderAddress,
      receiver_name: formData.receiverName,
      receiver_phone: formData.receiverPhone,
      receiver_address: formData.receiverAddress,
      weight: formData.weight ? parseFloat(formData.weight) : null,
      description: formData.description || null,
      courier_id: formData.courierId || null,
      created_by: user.id,
    });

    setIsSubmitting(false);

    if (error) {
      toast.error('Gagal membuat pengiriman');
      return;
    }

    toast.success('Pengiriman berhasil dibuat');
    setIsDialogOpen(false);
    setFormData({
      senderName: '',
      senderPhone: '',
      senderAddress: '',
      receiverName: '',
      receiverPhone: '',
      receiverAddress: '',
      weight: '',
      description: '',
      courierId: '',
    });
    fetchShipments();
  };

  const handleStatusChange = async (shipmentId: string, newStatus: string) => {
    const { error } = await supabase
      .from('shipments')
      .update({ status: newStatus as any })
      .eq('id', shipmentId);

    if (error) {
      toast.error('Gagal mengubah status');
      return;
    }

    toast.success('Status berhasil diubah');
    fetchShipments();
  };

  const filteredShipments = shipments.filter(s =>
    s.resi.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.sender_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.receiver_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Pengiriman</h1>
            <p className="text-muted-foreground">Kelola semua pengiriman</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Buat Pengiriman
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Buat Pengiriman Baru</DialogTitle>
                <DialogDescription>
                  Isi data pengiriman dengan lengkap
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-semibold">Data Pengirim</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="senderName">Nama Pengirim</Label>
                      <Input
                        id="senderName"
                        value={formData.senderName}
                        onChange={(e) => setFormData(prev => ({ ...prev, senderName: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="senderPhone">No. Telepon</Label>
                      <Input
                        id="senderPhone"
                        value={formData.senderPhone}
                        onChange={(e) => setFormData(prev => ({ ...prev, senderPhone: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="senderAddress">Alamat Pengirim</Label>
                    <Textarea
                      id="senderAddress"
                      value={formData.senderAddress}
                      onChange={(e) => setFormData(prev => ({ ...prev, senderAddress: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Data Penerima</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="receiverName">Nama Penerima</Label>
                      <Input
                        id="receiverName"
                        value={formData.receiverName}
                        onChange={(e) => setFormData(prev => ({ ...prev, receiverName: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="receiverPhone">No. Telepon</Label>
                      <Input
                        id="receiverPhone"
                        value={formData.receiverPhone}
                        onChange={(e) => setFormData(prev => ({ ...prev, receiverPhone: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="receiverAddress">Alamat Penerima</Label>
                    <Textarea
                      id="receiverAddress"
                      value={formData.receiverAddress}
                      onChange={(e) => setFormData(prev => ({ ...prev, receiverAddress: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Detail Paket</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="weight">Berat (kg)</Label>
                      <Input
                        id="weight"
                        type="number"
                        step="0.1"
                        value={formData.weight}
                        onChange={(e) => setFormData(prev => ({ ...prev, weight: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="courier">Kurir</Label>
                      <Select
                        value={formData.courierId}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, courierId: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih kurir" />
                        </SelectTrigger>
                        <SelectContent>
                          {couriers.map((courier) => (
                            <SelectItem key={courier.user_id} value={courier.user_id}>
                              {courier.profiles?.name || courier.profiles?.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Deskripsi Paket</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Buat Pengiriman
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cari resi, pengirim, penerima..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredShipments.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                Tidak ada data pengiriman
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Resi</TableHead>
                      <TableHead>Pengirim</TableHead>
                      <TableHead>Penerima</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredShipments.map((shipment) => (
                      <TableRow key={shipment.id}>
                        <TableCell className="font-mono font-medium">
                          {shipment.resi}
                        </TableCell>
                        <TableCell>{shipment.sender_name}</TableCell>
                        <TableCell>{shipment.receiver_name}</TableCell>
                        <TableCell>
                          <Badge className={`${statusColors[shipment.status]} text-white`}>
                            {statusOptions.find(s => s.value === shipment.status)?.label}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(shipment.created_at)}</TableCell>
                        <TableCell>
                          <Select
                            value={shipment.status}
                            onValueChange={(value) => handleStatusChange(shipment.id, value)}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {statusOptions.map((status) => (
                                <SelectItem key={status.value} value={status.value}>
                                  {status.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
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
