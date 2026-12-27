import Footer from "../component/Footer/Footer";
import AccountRoleGuard from "../component/AccountRoleGuard";
import Sidebar from "../sellerdashboard/sidebar/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AccountRoleGuard role="seller" allowSellerRegistration>
      <div data-seller-dashboard className="flex h-screen">

        {/* FIXED SIDEBAR */}
        <aside
          style={{
            position: "fixed",
            // top: 0,
            // left: 0,
            // height: "100vh",
          }}
        >
          <Sidebar />
        </aside>

        {/* RIGHT PANEL (SCROLLS) */}
        <div className="ml-[5em] flex h-full flex-1 flex-col overflow-y-auto">
          {/* CONTENT */}
          <main style={{ flexGrow: 1 }}>
            {children}
          </main>

        </div>

      </div>
    </AccountRoleGuard>
  );
}
