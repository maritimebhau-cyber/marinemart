import Footer from "../component/Footer/Footer";
import AccountRoleGuard from "../component/AccountRoleGuard";
import DashboardMenu from "./DashboardMenu";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AccountRoleGuard role="buyer">
      <div className="flex h-screen flex-col md:flex-row">
        <DashboardMenu />

        {/* RIGHT PANEL (SCROLLS) */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto md:ml-[270px]">
          {/* CONTENT */}
          <main id="top" className="scroll-mt-14" style={{ padding: "16px", flexGrow: 1 }}>
            {children}
          </main>

          {/* FOOTER (ALWAYS FULLY VISIBLE) */}
          <Footer />
        </div>

      </div>
    </AccountRoleGuard>
  );
}
