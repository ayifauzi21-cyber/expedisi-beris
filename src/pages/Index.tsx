import { Link } from 'react-router-dom';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Button } from '@/components/ui/button';
import { Package, Truck, Search, Shield, MapPin } from 'lucide-react';
import { useAppSettings } from '@/contexts/AppSettingsContext';

export default function Index() {
  const { appName } = useAppSettings();

  return (
    <div className="min-h-screen bg-background">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="container py-20">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            <Package className="h-4 w-4" />
            Solusi Ekspedisi Profesional
          </div>
          <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground md:text-6xl">
            Kelola Pengiriman dengan{' '}
            <span className="text-primary">Mudah & Efisien</span>
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground">
            {appName} adalah sistem manajemen ekspedisi lengkap untuk UMKM hingga perusahaan berkembang. 
            Lacak paket, kelola kurir, dan pantau semua pengiriman dalam satu platform.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/tracking">
              <Button size="lg" className="gap-2">
                <Search className="h-5 w-5" />
                Lacak Paket
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="gap-2">
                Masuk sebagai Staff
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border bg-card py-20">
        <div className="container">
          <h2 className="mb-12 text-center text-3xl font-bold text-foreground">
            Fitur Unggulan
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-background p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Truck className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Manajemen Kurir</h3>
              <p className="text-muted-foreground">
                Kelola tim kurir Anda dengan mudah dan pantau tugas pengiriman mereka secara real-time.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <MapPin className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Tracking Real-time</h3>
              <p className="text-muted-foreground">
                Pelanggan dapat melacak paket mereka kapan saja dengan nomor resi yang unik.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Keamanan Data</h3>
              <p className="text-muted-foreground">
                Data pengiriman Anda aman dengan sistem role-based access control yang ketat.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container text-center text-sm text-muted-foreground">
          © 2024 {appName}. Sistem Manajemen Ekspedisi Profesional.
        </div>
      </footer>
    </div>
  );
}
