import { Package } from 'lucide-react';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { cn } from '@/lib/utils';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
  textClassName?: string;
  iconClassName?: string;
}

export function AppLogo({ 
  size = 'md', 
  showText = true, 
  className,
  textClassName,
  iconClassName
}: AppLogoProps) {
  const { appName, logoUrl } = useAppSettings();

  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  };

  const iconSizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-7 w-7',
  };

  const textSizeClasses = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {logoUrl ? (
        <img 
          src={logoUrl} 
          alt={appName} 
          className={cn(sizeClasses[size], 'rounded-lg object-contain', iconClassName)}
        />
      ) : (
        <div className={cn(
          sizeClasses[size],
          'flex items-center justify-center rounded-lg bg-primary',
          iconClassName
        )}>
          <Package className={cn(iconSizeClasses[size], 'text-primary-foreground')} />
        </div>
      )}
      {showText && (
        <span className={cn(
          textSizeClasses[size],
          'font-bold text-foreground',
          textClassName
        )}>
          {appName}
        </span>
      )}
    </div>
  );
}
