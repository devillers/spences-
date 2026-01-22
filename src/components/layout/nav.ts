import type { LucideIcon } from "lucide-react"
import { Folder, HandCoins, LayoutDashboard, Plus, Shield, Store, Tags, Users } from "lucide-react"

export type NavItem = { href: string; label: string; icon: LucideIcon; adminOnly?: boolean }
export type NavGroup = { label?: string; items: NavItem[] }

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/projets", label: "Projet", icon: Folder },
      { href: "/depenses/new", label: "Nouvelle dépense", icon: Plus }
    ]
  },
  {
    label: "Recettes",
    items: [
      { href: "/recettes/guests", label: "Guests", icon: Users },
      { href: "/recettes/autre", label: "Autre", icon: HandCoins }
    ]
  },
  {
    label: "Admin",
    items: [
      { href: "/admin/dashboard", label: "Admin dashboard", icon: Shield, adminOnly: true },
      { href: "/admin/categories", label: "Catégories", icon: Tags, adminOnly: true },
      { href: "/admin/vendors", label: "Fournisseurs", icon: Store, adminOnly: true }
    ]
  }
]
