import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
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
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, MapPin, Phone, User, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

interface Shipment {
  id: string;
  resi: string;
  sender_name: string;
  sender_phone: string;
  sender_address: string;
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  status: string;
  weight: number | null;
  description: string | null;
}

const statusOptions = [
  { value: 'picked_up', label: 'Sudah Diambil' },
  { value: 'in_transit', label: 'Dalam Perjalanan' },
  { value: 'out_for_delivery', label: 'Sedang Dikirim' },
  { value: 'delivered', label: 'Terkirim' },
  { value: 'failed', label: 'Gagal Kirim' },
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

export default function MyTasks() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      fetchMyTasks();
    }
  }, [user]);

  const fetchMyTasks = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('courier_id', user.id)
      .neq('status', 'delivered')
      .neq('status', 'returned')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Gagal memuat data');
      return;
    }

    setShipments(data || []);
    setIsLoading(false);
  };

  const handleUpdateStatus = async () => {
    if (!selectedShipment || !newStatus) return;

    setIsSubmitting(true);

    // Update shipment status
    const { error: updateError } = await supabase
      .from('shipments')
      .update({ status: newStatus as any })
      .eq('id', selectedShipment.id);

    if (updateError) {
      toast.error('Gagal mengubah status');
      setIsSubmitting(false);
      return;
    }

    // Add note to history if provided
    if (note.trim()) {
      await supabase.from('shipment_history').insert({
        shipment_id: selectedShipment.id,
        status: newStatus as any,
        note: note.trim(),
        updated_by: user?.id,
      });
    }

    toast.success('Status berhasil diperbarui');
    setSelectedShipment(null);
    setNewStatus('');
    setNote('');
    setIsSubmitting(false);
    fetchMyTasks();
  };

  const getStatusLabel = (status: string) => {
    return statusOptions.find(s => s.value === status)?.label || status;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Tugas Saya</h1>
          <p className="text-muted-foreground">Daftar pengiriman yang ditugaskan kepada Anda</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : shipments.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CheckCircle2 className="mb-4 h-12 w-12 text-green-500" />
              <h3 className="text-lg font-semibold">Tidak Ada Tugas</h3>
              <p className="text-muted-foreground">Semua pengiriman sudah selesai</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shipments.map((shipment) => (
              <Card key={shipment.id} className="cursor-pointer transition-shadow hover:shadow-lg" onClick={() => {
                setSelectedShipment(shipment);
                setNewStatus(shipment.status);
              }}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-mono text-lg">{shipment.resi}</CardTitle>
                    <Badge className={`${statusColors[shipment.status]} text-white`}>
                      {getStatusLabel(shipment.status)}
                    </Badge>
                  </div>
                  <CardDescription>
                    {shipment.weight && `${shipment.weight} kg`}
                    {shipment.description && ` • ${shipment.description}`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-2">
                    <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{shipment.receiver_name}</p>
                      <p className="text-xs text-muted-foreground">Penerima</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm">{shipment.receiver_phone}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm">{shipment.receiver_address}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={!!selectedShipment} onOpenChange={() => setSelectedShipment(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Status Pengiriman</DialogTitle>
              <DialogDescription>
                Resi: {selectedShipment?.resi}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Status Baru</label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Catatan (opsional)</label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tambahkan catatan..."
                />
              </div>

              <Button 
                onClick={handleUpdateStatus} 
                className="w-full"
                disabled={isSubmitting || !newStatus}
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Status
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
