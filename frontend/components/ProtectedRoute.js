'use client';

import { useAuthStore } from '../store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        Loading Manufacturing ERP Session...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const isAllowed =
    !allowedRoles ||
    allowedRoles.length === 0 ||
    allowedRoles.includes('All') ||
    user.role === 'Admin' ||
    allowedRoles.includes(user.role);

  if (!isAllowed) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center' }}>
        <h2 style={{ color: '#f43f5e', marginBottom: '1rem' }}>403 - Access Denied</h2>
        <p style={{ color: 'var(--text-muted)' }}>Your role '{user.role}' is not authorized to access this module.</p>
      </div>
    );
  }

  return children;
}
