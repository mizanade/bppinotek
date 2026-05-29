"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Merchants", href: "/merchants" },
  { label: "Products", href: "/products" },
  { label: "Orders", href: "/orders" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white border-r border-[#e5e7eb] flex flex-col shrink-0">
      <div className="p-6 border-b border-[#e5e7eb]">
        <h1 className="text-xl font-bold text-[#172033]">INOTEK BPP</h1>
        <p className="text-xs text-[#667085] mt-0.5">
          Open Commerce Dashboard
        </p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[#e8f0fe] text-[#3285e6]"
                  : "text-[#667085] hover:text-[#172033] hover:bg-gray-50"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-[#e5e7eb]">
        <p className="text-xs text-[#667085]">INOTEK Foundation</p>
      </div>
    </aside>
  );
}
