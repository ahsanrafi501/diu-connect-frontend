'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const PwaContext = createContext<{
  installed: boolean;
  canInstall: boolean;
  installing: boolean;
  error: string;
  install: () => Promise<void>;
} | null>(null);

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    navigator.userAgent.includes(' DIUConnectAndroid/')
  );
}

function subscribeDisplayMode(notify: () => void) {
  const query = window.matchMedia('(display-mode: standalone)');
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const standalone = useSyncExternalStore(subscribeDisplayMode, isStandalone, () => false);
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('diu-installed-app', standalone);
    return () => document.documentElement.classList.remove('diu-installed-app');
  }, [standalone]);

  useEffect(() => {
    const beforeInstall = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallEvent);
    };
    const appInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', beforeInstall);
    window.addEventListener('appinstalled', appInstalled);

    const register = () => {
      if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
      void navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch(() => {
          // Installation through the browser menu and online use remain available.
          console.warn('DIU Connect offline screen could not be registered.');
        });
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });

    return () => {
      window.removeEventListener('load', register);
      window.removeEventListener('beforeinstallprompt', beforeInstall);
      window.removeEventListener('appinstalled', appInstalled);
    };
  }, []);

  async function install() {
    if (!prompt || installing) return;
    setInstalling(true);
    setError('');
    setPrompt(null); // Browser install prompts are single use.
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setError('Use your browser menu to install DIU Connect instead.');
    } finally {
      setInstalling(false);
    }
  }

  return (
    <PwaContext.Provider
      value={{
        installed: standalone || installed,
        canInstall: !!prompt,
        installing,
        error,
        install,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  const value = useContext(PwaContext);
  if (!value) throw new Error('usePwa must be used inside PwaProvider');
  return value;
}
