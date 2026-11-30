'use client';
import React, { useEffect, useState, useCallback } from 'react';
import ComposerModal from '@/components/ComposerModal';
import WelcomeModal from '@/components/WelcomeModal';

export default function LayoutClient({ children }: { children: React.ReactNode }) {
  const [composerOpen, setComposerOpen] = useState(false);

  const onOpen = useCallback(() => setComposerOpen(true), []);
  const onClose = useCallback(() => setComposerOpen(false), []);

  useEffect(() => {
    window.addEventListener('open-composer', onOpen);
    return () => window.removeEventListener('open-composer', onOpen);
  }, [onOpen]);

  return (
    <>
      {children}
      <ComposerModal open={composerOpen} onClose={onClose} />
      <WelcomeModal />
    </>
  );
}
