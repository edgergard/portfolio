'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { AssistantContext, type Assistant, type Look } from './context';
import { useDemoVoice } from './demo/useDemoVoice';

/** One conversation for the first screen and the floating menu, kept while pages change. */
const AssistantProvider = ({ children }: { children: ReactNode }) => {
  const voice = useDemoVoice();
  const sway = useRef({ x: 0, y: 0 });
  const [open, setOpen] = useState(false);
  const [berth, setBerth] = useState<HTMLElement | null>(null);
  const [away, setAway] = useState(true);
  const [look, setLook] = useState<Look>('glass');
  const { status, turns, heard, level, ask, introduce, talk, stop } = voice;

  const value = useMemo<Assistant>(() => ({
    status, turns, heard, level, ask, introduce, talk, stop,
    sway, open, setOpen, berth, setBerth, away, setAway, look, setLook,
  }), [status, turns, heard, level, ask, introduce, talk, stop, open, berth, away, look]);

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
};

export default AssistantProvider;
