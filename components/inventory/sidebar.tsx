"use client"

import { Wrench, LayoutDashboard, Package, ShoppingCart } from "lucide-react"

type Page = "dash" | "prods" | "sales"

interface SidebarProps {
  activePage: Page
  onPageChange: (page: Page) => void
}

export function Sidebar({ activePage, onPageChange }: SidebarProps) {
  const navItems: { id: Page; label: string; icon: React.ReactNode }[] = [
    { id: "dash", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "prods", label: "Productos", icon: <Package className="w-4 h-4" /> },
    { id: "sales", label: "Ventas", icon: <ShoppingCart className="w-4 h-4" /> },
  ]

  return (
    <div className="w-[180px] bg-[var(--surf)] border-r border-[var(--bord)] flex flex-col shrink-0">
      {/* Logo */}
      <div className="p-4 border-b border-[var(--bord)] flex items-center gap-2">
        <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
        <div>
          <div className="font-bold text-[13px] leading-tight text-[var(--txt)]">Stocksy</div>
          <div className="text-[10px] text-[var(--mut)]">Inventario</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-2 flex-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onPageChange(item.id)}
            className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-xs mb-0.5 transition-all ${
              activePage === item.id
                ? "bg-[rgba(249,115,22,0.12)] text-[var(--acc)] font-semibold"
                : "text-[var(--mut)] hover:bg-[var(--surf2)] hover:text-[var(--txt)]"
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3.5 py-2.5 border-t border-[var(--bord)] text-[9px] text-[var(--mut)]">
        v1.0.0 — 2025
      </div>
    </div>
  )
}
