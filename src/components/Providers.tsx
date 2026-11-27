'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { SessionProvider } from 'next-auth/react';
import { ToastProvider } from './Toast';

interface CurrencyContextType {
  currency: 'USD' | 'PHP';
  setCurrency: (c: 'USD' | 'PHP') => void;
  toggleCurrency: () => void;
  formatPrice: (usd: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: 'USD',
  setCurrency: () => {},
  toggleCurrency: () => {},
  formatPrice: (usd: number) => `$${usd}`,
});

export function useCurrency() {
  return useContext(CurrencyContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<'USD' | 'PHP'>('USD');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Check saved theme or default to light mode for welcoming consumer SaaS feel
    const savedTheme = localStorage.getItem('huntly_theme');
    if (savedTheme === 'dark') {
      setTheme('dark');
      document.documentElement.classList.add('dark');
    } else {
      setTheme('light');
      document.documentElement.classList.remove('dark');
    }

    const savedCurrency = localStorage.getItem('huntly_currency');
    if (savedCurrency === 'PHP' || savedCurrency === 'USD') {
      setCurrencyState(savedCurrency);
    }
  }, []);

  const setCurrency = (c: 'USD' | 'PHP') => {
    setCurrencyState(c);
    localStorage.setItem('huntly_currency', c);
  };

  const toggleCurrency = () => {
    const next = currency === 'USD' ? 'PHP' : 'USD';
    setCurrency(next);
  };

  const formatPrice = (usd: number) => {
    if (currency === 'PHP') {
      const php = Math.round((usd * 56) / 10) * 10;
      return `₱${php.toLocaleString()}`;
    }
    return `$${usd.toLocaleString()}`;
  };

  return (
    <SessionProvider>
      <CurrencyContext.Provider value={{ currency, setCurrency, toggleCurrency, formatPrice }}>
        <ToastProvider>{children}</ToastProvider>
      </CurrencyContext.Provider>
    </SessionProvider>
  );
}
