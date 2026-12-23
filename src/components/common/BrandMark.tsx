interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-9 w-9' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="url(#pdBrandGradient)" />
      <path
        d="M11 25L17.5 14L22.5 22L26 16.5L29 25"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="25" r="2.2" fill="#5EEAD4" />
      <circle cx="29" cy="25" r="2.2" fill="#93C5FD" />
      <defs>
        <linearGradient id="pdBrandGradient" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0F294A" />
          <stop offset="1" stopColor="#0D9488" />
        </linearGradient>
      </defs>
    </svg>
  );
}
