import Image from "next/image";
import Link from "next/link";
import { ArrowUp, Headset, LayoutGrid, MessagesSquare, Send, Store } from "lucide-react";
import logo from "../../../public/images/marinemart.png";
import styles from "./Footer.module.css";

const footerGroups = [
  {
    title: "Marketplace",
    links: [
      { label: "MarineMart home", href: "/" },
      { label: "Browse categories", href: "/#browse-categories" },
      { label: "Marine services", href: "/#maritime-categories" },
      { label: "More for You", href: "/#more-for-you" },
    ],
  },
  {
    title: "Help & Support",
    links: [
      { label: "Support tickets", href: "/dashboard/mytickets" },
      { label: "Messages", href: "/component/messages" },
      { label: "Know your seller", href: "/dashboard/knowyourseller" },
      { label: "Account settings", href: "/sellerdashboard/settings" },
    ],
  },
  {
    title: "Supplier Tool Kit",
    links: [
      { label: "Sell on MarineMart", href: "/component/seller" },
      { label: "Latest buyer leads", href: "/sellerdashboard/buyleads" },
      { label: "Manage products", href: "/sellerdashboard/products" },
      { label: "Lead manager", href: "/sellerdashboard/leadmanager" },
    ],
  },
  {
    title: "Buyer Tool Kit",
    links: [
      { label: "Request quotes", href: "/#get-quotes" },
      { label: "Buyer profile", href: "/dashboard/profile" },
      { label: "Buyer dashboard", href: "/component/buyers" },
      { label: "Ship with MarineMart", href: "/component/shipwitheim" },
    ],
  },
  {
    title: "Business Tools",
    links: [
      { label: "Supplier profile", href: "/sellerdashboard/profile" },
      { label: "List a product", href: "/sellerdashboard/products/addproduct" },
      { label: "Photos & documents", href: "/sellerdashboard/photoanddoc" },
      { label: "Paid services", href: "/sellerdashboard/paidservices" },
    ],
  },
];

const shortcuts = [
  { icon: LayoutGrid, label: "Browse categories", href: "/#browse-categories" },
  { icon: Send, label: "Get quotes", href: "/#get-quotes" },
  { icon: Store, label: "Start selling", href: "/component/seller" },
];

export default function Footer() {
  return (
    <footer className={`${styles.footer} w-full border-t border-[#e1e1e1] bg-[#f2f2f2] text-sm text-[#7a7a7a]`}>
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-[3.125%]">
        <div className={`${styles.directory} pt-8 pb-6`}>
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-[25px] font-bold tracking-tight text-[#2d3dbf]">
              <Image src={logo} width={44} height={44} alt="" />
              MarineMart
            </Link>
            <p className="my-3 max-w-[34ch] leading-[22px]">
              Find suppliers for ship repairs, marine equipment, and port services worldwide.
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-black">
              <Link href="/dashboard/mytickets" prefetch={false} className="inline-flex items-center gap-2 py-1">
                <Headset size={17} aria-hidden="true" className="text-[#2d3dbf]" />
                Contact support
              </Link>
              <Link href="/component/messages" prefetch={false} className="inline-flex items-center gap-2 py-1">
                <MessagesSquare size={17} aria-hidden="true" className="text-[#2d3dbf]" />
                Messages
              </Link>
            </div>
          </div>

          <nav aria-label="Footer" className={styles.navigation}>
            {footerGroups.map(({ title, links }) => (
              <div key={title}>
                <h2 className="mb-2 font-bold text-black">{title}</h2>
                <ul>
                  {links.map(({ label, href }) => (
                    <li key={href}>
                      <Link href={href} prefetch={false} className="inline-block py-1">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <nav aria-label="Quick links" className="mb-5 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-black">
          <span className="mr-3 text-sm">Quick links</span>
          {shortcuts.map(({ icon: Icon, label, href }) => (
            <Link key={href} href={href} prefetch={false} className="inline-flex items-center gap-2 rounded-lg border border-[#e1e1e1] px-3 py-2">
              <Icon size={16} aria-hidden="true" className="text-[#2d3dbf]" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e1e1e1] py-3 text-xs">
          <a href="#top" className="inline-flex items-center gap-2 py-1 font-semibold text-[#2d3dbf]">
            Back to top <ArrowUp size={14} aria-hidden="true" />
          </a>
          <p>© {new Date().getFullYear()} MarineMart<span className={styles.rights}>. All rights reserved.</span></p>
        </div>
      </div>
    </footer>
  );
}
