'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '../store/authStore';
import {
  LayoutDashboard, Users, Package, Warehouse, ShoppingCart,
  Factory, CheckCircle2, Truck, BarChart3, History
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['All'] },
  { href: '/customers', label: 'Customer Management', icon: Users, roles: ['Sales Executive'] },
  { href: '/products', label: 'Products & BOM', icon: Package, roles: ['Inventory Manager'] },
  { href: '/inventory', label: 'Inventory Stock', icon: Warehouse, roles: ['Inventory Manager'] },
  { href: '/orders', label: 'Sales Orders', icon: ShoppingCart, roles: ['Sales Executive'] },
  { href: '/production', label: 'Production Planning', icon: Factory, roles: ['Production Manager'] },
  { href: '/qc', label: 'Quality Control', icon: CheckCircle2, roles: ['Quality Inspector'] },
  { href: '/dispatch', label: 'Dispatch Management', icon: Truck, roles: ['Dispatch Manager'] },
  { href: '/reports', label: 'Reports', icon: BarChart3, roles: ['All'] },
  { href: '/audit-logs', label: 'Audit Trail Logs', icon: History, roles: ['All'] }
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuthStore();

  return (
    <aside className="erp-sidebar">
      <div className="sidebar-label">Main navigation</div>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        const isAuthorized = item.roles.includes('All') || user?.role === 'Admin' || item.roles.includes(user?.role);
        if (!isAuthorized) return null;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`sidebar-link${isActive ? ' active' : ''}`}
            title={item.label}
          >
            <Icon size={18} strokeWidth={1.9} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </aside>
  );
}
