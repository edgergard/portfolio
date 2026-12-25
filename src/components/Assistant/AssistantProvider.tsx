'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { AssistantContext, type Assistant } from './context';
import { useDemoVoice } from './demo/useDemoVoice';

/** One conversation for the first screen and the floating menu, kept while pages change. */
const AssistantProvider = ({ children }: { children: ReactNode }) => {
  const voice = useDemoVoice();
  const [open, setOpen] = useState(false);
  const [berth, setBerth] = useState<HTMLElement | null>(null);
  const [away, setAway] = useState(true);
  const { status, turns, heard, level, ask, introduce, talk, stop } = voice;

  const value = useMemo<Assistant>(() => ({
    status, turns, heard, level, ask, introduce, talk, stop,
    open, setOpen, berth, setBerth, away, setAway,
  }), [status, turns, heard, level, ask, introduce, talk, stop, open, berth, away]);

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
};

export default AssistantProvider;
