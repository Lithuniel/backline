'use client';

import { useEffect, useState } from 'react';

function takeTokenFromUrl(): string | undefined {
  const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
  if (!token) {
    return undefined;
  }
  window.history.replaceState(null, '', window.location.pathname);
  return token;
}

export function useLinkToken(): string | null | undefined {
  const [token, setToken] = useState<string | null>();

  useEffect(() => {
    const read = () => setToken((current) => takeTokenFromUrl() ?? current ?? null);
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  return token;
}
