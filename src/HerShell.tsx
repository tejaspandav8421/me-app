import { Outlet } from 'react-router';
import { PrefsProvider, Toast } from '@s4s/ui';
import { SessionProvider } from '@/lib/session';
import './ui/styles.css';

export default function HerShell() {
  return (
    <PrefsProvider storageKey="s4s.her">
      <SessionProvider>
        <div className="app">
          <Outlet />
          <Toast />
        </div>
      </SessionProvider>
    </PrefsProvider>
  );
}
