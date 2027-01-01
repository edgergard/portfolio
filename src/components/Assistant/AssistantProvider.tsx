'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { AssistantContext, type Assistant } from './context';
import { useVoice } from './useVoice';

/** One conversation for the first screen and the floating menu, kept while pages change. */
const AssistantProvider = ({ children }: { children: ReactNode }) => {
  const voice = useVoice();
  const [open, setOpen] = useState(false);
  const [berth, setBerth] = useState<HTMLElement | null>(null);
  const [away, setAway] = useState(true);

  const value = useMemo<Assistant>(() => ({
    ...voice, open, setOpen, berth, setBerth, away, setAway,
  }), [voice, open, berth, away]);

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
};

export default AssistantProvider;
