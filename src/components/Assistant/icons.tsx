const Icon = ({ d, size = 22 }: { d: string; size?: number }) => (
  <svg
    aria-hidden
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

type Props = { size?: number };

export const MicIcon = ({ size }: Props) => (
  <Icon size={size} d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
);

export const SendIcon = ({ size }: Props) => <Icon size={size} d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />;

export const StopIcon = ({ size = 22 }: Props) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />
  </svg>
);

export const CheckIcon = ({ size }: Props) => <Icon size={size} d="m5 12.5 4.5 4.5L19 7.5" />;

export const SoundIcon = ({ on, size }: Props & { on: boolean }) => (
  <Icon
    size={size}
    d={`M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z ${on
      ? 'M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.7 7.7 0 0 1 0 10.8'
      : 'm16 9.5 5 5M21 9.5l-5 5'}`}
  />
);

export const CloseIcon = ({ size }: Props) => <Icon size={size} d="M6 6l12 12M18 6 6 18" />;
