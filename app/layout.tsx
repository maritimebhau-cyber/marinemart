import StorefrontHeader from "./component/NavBar/StorefrontHeader";
import { cookies } from "next/headers";
import { marketCookie, marketplaceSession } from "./lib/marketplaceSession";
// @ts-ignore - Next.js handles global CSS imports
import "./globals.css";
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await marketplaceSession((await cookies()).get(marketCookie)?.value);
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, boxSizing: "border-box" }}>
        <StorefrontHeader role={session?.role ?? null} name={session?.name} verified={session?.verified} />
        <main>{children}</main>
      </body>
    </html>
  );
}
