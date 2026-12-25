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

export const CloseIcon = ({ size }: Props) => <Icon size={size} d="M6 6l12 12M18 6 6 18" />;
