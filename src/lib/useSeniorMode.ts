'use client';

import { useState, useEffect, useCallback } from 'react';

export function useSeniorMode() {
  const [isSenior, setIsSeniorState] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('haq_senior_view');
      if (saved === 'true') {
        setIsSeniorState(true);
        document.body.classList.add('senior-mode');
      }
    } catch {
      // ignore SSR or storage restrictions
    }
  }, []);

  const setSenior = useCallback((enabled: boolean) => {
    setIsSeniorState(enabled);
    try {
      localStorage.setItem('haq_senior_view', enabled ? 'true' : 'false');
      if (enabled) {
        document.body.classList.add('senior-mode');
      } else {
        document.body.classList.remove('senior-mode');
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleSenior = useCallback(() => {
    setSenior(!isSenior);
  }, [isSenior, setSenior]);

  return { isSenior, toggleSenior, setSenior };
}
