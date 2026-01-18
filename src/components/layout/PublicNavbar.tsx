import { Link } from 'react-router-dom';
import { Search, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLogo } from '@/components/AppLogo';

export function PublicNavbar() {
  return (
    <nav className="border-b border-border bg-card">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <AppLogo size="md" />
          </Link>

          <div className="flex items-center gap-4">
            <Link to="/tracking">
              <Button variant="ghost" className="gap-2">
                <Search className="h-4 w-4" />
                Lacak Paket
              </Button>
            </Link>
            <Link to="/login">
              <Button className="gap-2">
                <LogIn className="h-4 w-4" />
                Masuk
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
