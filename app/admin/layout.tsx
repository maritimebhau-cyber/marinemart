import type { ReactNode } from 'react';
import AdminShell from './adminsidebar/sidebaradmin';
import { WorkspaceProvider } from './workspace';
import './admin.css';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mm-admin">
      <WorkspaceProvider><AdminShell>{children}</AdminShell></WorkspaceProvider>
    </div>
  );
}
