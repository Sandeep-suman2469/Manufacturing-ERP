'use client';

import React from 'react';
import { useAuthStore } from '../store/authStore';
import { ShieldCheck, LogOut, Search } from 'lucide-react';
import Link from 'next/link';

export default function Navbar({ searchQuery = '', setSearchQuery }) {
  const { user, logout } = useAuthStore();
  const initials = user?.name?.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

  return (
    <header className="glass-panel erp-navbar">
      <Link href="/dashboard" className="erp-brand">
        <div className="erp-logo">🏭</div>
        <div style={{ minWidth: 0 }}>
          <div className="erp-brand-title gradient-text">Manufacturing ERP</div>
          <div className="erp-brand-subtitle">Order processing & production management</div>
        </div>
      </Link>

      {setSearchQuery ? (
        <div className="erp-search">
          <Search size={17} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'#8491a7' }} />
          <input
            type="text"
            placeholder="Search orders, products and customers..."
            className="form-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      ) : <div />}

      {user && (
        <div className="erp-user-area">
          <div className="erp-avatar">{initials}</div>
          <div className="erp-user-copy">
            <div className="erp-user-name">{user.name}</div>
            <div className="erp-user-role"><ShieldCheck size={12} /> {user.role}</div>
          </div>
          <button onClick={logout} className="btn btn-secondary btn-sm" title="Log out">
            <LogOut size={15} /><span>Logout</span>
          </button>
        </div>
      )}
    </header>
  );
}
