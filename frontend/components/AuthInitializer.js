'use client';

import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

export default function AuthInitializer({ children }) {
  const checkUser = useAuthStore((state) => state.checkUser);

  useEffect(() => {
    checkUser();
  }, [checkUser]);

  return children;
}
