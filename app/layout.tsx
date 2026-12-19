import StorefrontHeader from "./component/NavBar/StorefrontHeader";
// @ts-ignore - Next.js handles global CSS imports
import "./globals.css";
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, boxSizing: "border-box" }}>
        <StorefrontHeader />
        <main>{children}</main>
      </body>
    </html>
  );
}
