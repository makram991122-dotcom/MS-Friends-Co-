export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={light ? '#10B981' : '#0A2540'}
        />
        <path
          d="M18 7.5L26.5 11.2V17.4C26.5 22.8 22.85 27.6 18 29.1C13.15 27.6 9.5 22.8 9.5 17.4V11.2L18 7.5Z"
          fill={light ? '#0A2540' : '#0F365E'}
          stroke="#10B981"
          strokeWidth="1.5"
        />
        <path
          d="M16.25 13H19.75V16.25H23V19.75H19.75V23H16.25V19.75H13V16.25H16.25V13Z"
          fill="#10B981"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap ${
            light ? 'text-white' : 'text-[#0A2540]'
          }`}
        >
          MS FRIENDS &amp; CO
        </span>
        <span
          className={`font-mono text-[11px] font-medium tracking-tight whitespace-nowrap mt-0.5 ${
            light ? 'text-emerald-300' : 'text-emerald-700'
          }`}
        >
          msfriendsandco.com
        </span>
      </div>
    </div>
  );
}

export function formatPkr(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function formatWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits || '923334773008';
}
