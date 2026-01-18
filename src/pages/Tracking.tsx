import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, Package, MapPin, User, Phone, Clock, CheckCircle2, Truck, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

interface Shipment {
  id: string;
  resi: string;
  sender_name: string;
  receiver_name: string;
  receiver_address: string;
  status: string;
  created_at: string;
}

interface ShipmentHistory {
  id: string;
  status: string;
  note: string | null;
  created_at: string;
}

const statusMap: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending: { label: 'Menunggu Pickup', color: 'bg-yellow-500', icon: Clock },
  picked_up: { label: 'Sudah Diambil', color: 'bg-blue-500', icon: Package },
  in_transit: { label: 'Dalam Perjalanan', color: 'bg-indigo-500', icon: Truck },
  out_for_delivery: { label: 'Sedang Dikirim', color: 'bg-purple-500', icon: MapPin },
  delivered: { label: 'Terkirim', color: 'bg-green-500', icon: CheckCircle2 },
  failed: { label: 'Gagal Kirim', color: 'bg-red-500', icon: Clock },
  returned: { label: 'Dikembalikan', color: 'bg-gray-500', icon: Package },
};

export default function Tracking() {
  const [resi, setResi] = useState('');
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [history, setHistory] = useState<ShipmentHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resi.trim()) {
      toast.error('Masukkan nomor resi');
      return;
    }

    setIsLoading(true);
    setSearched(true);

    // Fetch shipment
    const { data: shipmentData, error: shipmentError } = await supabase
      .from('shipments')
      .select('id, resi, sender_name, receiver_name, receiver_address, status, created_at')
      .eq('resi', resi.trim().toUpperCase())
      .maybeSingle();

    if (shipmentError) {
      toast.error('Terjadi kesalahan');
      setIsLoading(false);
      return;
    }

    if (!shipmentData) {
      setShipment(null);
      setHistory([]);
      setIsLoading(false);
      return;
    }

    setShipment(shipmentData);

    // Fetch history
    const { data: historyData } = await supabase
      .from('shipment_history')
      .select('id, status, note, created_at')
      .eq('shipment_id', shipmentData.id)
      .order('created_at', { ascending: false });

    setHistory(historyData || []);
    setIsLoading(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <PublicNavbar />

      <div className="container py-12">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Link>

        <div className="mx-auto max-w-2xl">
          <div className="mb-8 text-center">
            <h1 className="mb-2 text-3xl font-bold text-foreground">Lacak Pengiriman</h1>
            <p className="text-muted-foreground">
              Masukkan nomor resi untuk melacak status pengiriman Anda
            </p>
          </div>

          <Card className="mb-8">
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Masukkan nomor resi (contoh: EXP2024010112345)"
                    value={resi}
                    onChange={(e) => setResi(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Mencari...' : 'Lacak'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {searched && !shipment && !isLoading && (
            <Card>
              <CardContent className="py-12 text-center">
                <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                <h3 className="mb-2 text-lg font-semibold">Pengiriman Tidak Ditemukan</h3>
                <p className="text-muted-foreground">
                  Pastikan nomor resi yang Anda masukkan sudah benar
                </p>
              </CardContent>
            </Card>
          )}

          {shipment && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardDescription>Nomor Resi</CardDescription>
                      <CardTitle className="font-mono text-xl">{shipment.resi}</CardTitle>
                    </div>
                    {statusMap[shipment.status] && (
                      <Badge className={`${statusMap[shipment.status].color} text-white`}>
                        {statusMap[shipment.status].label}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <User className="mt-0.5 h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Pengirim</p>
                        <p className="font-medium">{shipment.sender_name}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <User className="mt-0.5 h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Penerima</p>
                        <p className="font-medium">{shipment.receiver_name}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Alamat Tujuan</p>
                      <p className="font-medium">{shipment.receiver_address}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Riwayat Pengiriman</CardTitle>
                </CardHeader>
                <CardContent>
                  {history.length === 0 ? (
                    <p className="text-center text-muted-foreground">Belum ada riwayat</p>
                  ) : (
                    <div className="space-y-4">
                      {history.map((item, index) => {
                        const status = statusMap[item.status];
                        const StatusIcon = status?.icon || Clock;
                        return (
                          <div key={item.id} className="relative flex gap-4 pl-6">
                            {index !== history.length - 1 && (
                              <div className="absolute left-[11px] top-8 h-full w-0.5 bg-border" />
                            )}
                            <div className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full ${status?.color || 'bg-muted'}`}>
                              <StatusIcon className="h-3.5 w-3.5 text-white" />
                            </div>
                            <div className="flex-1 pb-4">
                              <p className="font-medium">{status?.label || item.status}</p>
                              {item.note && (
                                <p className="text-sm text-muted-foreground">{item.note}</p>
                              )}
                              <p className="mt-1 text-xs text-muted-foreground">
                                {formatDate(item.created_at)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
