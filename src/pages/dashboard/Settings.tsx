import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, User, Lock, Settings2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';

export default function Settings() {
  const { user, role } = useAuth();
  const { appName: currentAppName, logoUrl: currentLogoUrl, refetch: refetchSettings } = useAppSettings();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // App settings (admin only)
  const [appName, setAppName] = useState('');
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = role === 'admin';

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  useEffect(() => {
    setAppName(currentAppName);
    setLogoPreview(currentLogoUrl);
  }, [currentAppName, currentLogoUrl]);

  const fetchProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('name, phone')
      .eq('id', user.id)
      .single();

    if (data) {
      setName(data.name);
      setPhone(data.phone || '');
    }

    setIsLoading(false);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);

    const { error } = await supabase
      .from('profiles')
      .update({ name, phone: phone || null })
      .eq('id', user.id);

    setIsSaving(false);

    if (error) {
      toast.error('Gagal menyimpan profil');
      return;
    }

    toast.success('Profil berhasil diperbarui');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error('Password baru tidak sama');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }

    setIsSaving(true);

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setIsSaving(false);

    if (error) {
      toast.error('Gagal mengubah password');
      return;
    }

    toast.success('Password berhasil diubah');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('File harus berupa gambar');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 2MB');
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpdateAppSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    setIsSaving(true);
    setIsUploadingLogo(!!logoFile);

    try {
      let newLogoUrl = currentLogoUrl;

      // Upload new logo if selected
      if (logoFile) {
        const fileExt = logoFile.name.split('.').pop();
        const fileName = `logo-${Date.now()}.${fileExt}`;

        // Delete old logo if exists
        if (currentLogoUrl) {
          const oldPath = currentLogoUrl.split('/').pop();
          if (oldPath) {
            await supabase.storage.from('app-assets').remove([oldPath]);
          }
        }

        const { error: uploadError } = await supabase.storage
          .from('app-assets')
          .upload(fileName, logoFile, { upsert: true });

        if (uploadError) {
          throw new Error('Gagal mengupload logo');
        }

        const { data: urlData } = supabase.storage
          .from('app-assets')
          .getPublicUrl(fileName);

        newLogoUrl = urlData.publicUrl;
      } else if (logoPreview === null && currentLogoUrl) {
        // Remove logo if preview is null but there was a previous logo
        const oldPath = currentLogoUrl.split('/').pop();
        if (oldPath) {
          await supabase.storage.from('app-assets').remove([oldPath]);
        }
        newLogoUrl = null;
      }

      // Update app settings
      const { error: updateError } = await supabase
        .from('app_settings')
        .update({ 
          app_name: appName, 
          logo_url: newLogoUrl 
        })
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all rows

      if (updateError) {
        throw new Error('Gagal menyimpan pengaturan');
      }

      await refetchSettings();
      setLogoFile(null);
      toast.success('Pengaturan aplikasi berhasil diperbarui');
    } catch (error: any) {
      toast.error(error.message || 'Gagal menyimpan pengaturan');
    } finally {
      setIsSaving(false);
      setIsUploadingLogo(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Pengaturan</h1>
          <p className="text-muted-foreground">Kelola akun dan preferensi Anda</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profil
              </CardTitle>
              <CardDescription>Ubah informasi profil Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={user?.email || ''} disabled />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Nama</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Telepon</Label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                  />
                </div>

                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Simpan Perubahan
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Keamanan
              </CardTitle>
              <CardDescription>Ubah password akun Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="newPassword">Password Baru</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    required
                  />
                </div>

                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Ubah Password
                </Button>
              </form>
            </CardContent>
          </Card>

          {isAdmin && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings2 className="h-5 w-5" />
                  Pengaturan Aplikasi
                </CardTitle>
                <CardDescription>Ubah nama dan logo aplikasi (hanya admin)</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateAppSettings} className="space-y-4">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="appName">Nama Aplikasi</Label>
                        <Input
                          id="appName"
                          value={appName}
                          onChange={(e) => setAppName(e.target.value)}
                          placeholder="Nama aplikasi"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Logo Aplikasi</Label>
                      <div className="flex items-start gap-4">
                        {logoPreview ? (
                          <div className="relative">
                            <img 
                              src={logoPreview} 
                              alt="Logo preview" 
                              className="h-20 w-20 rounded-lg border border-border object-contain"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute -right-2 -top-2 h-6 w-6"
                              onClick={handleRemoveLogo}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted">
                            <Upload className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 space-y-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleLogoSelect}
                            className="hidden"
                            id="logo-upload"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="mr-2 h-4 w-4" />
                            Pilih Logo
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            Format: JPG, PNG, WebP. Maks 2MB.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isUploadingLogo ? 'Mengupload...' : 'Simpan Pengaturan'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
