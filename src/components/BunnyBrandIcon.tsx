interface BunnyBrandIconProps {
  className?: string;
}

export function BunnyBrandIcon({ className = 'h-9 w-9' }: BunnyBrandIconProps) {
  return (
    <svg
      viewBox="0 0 40 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14.6 18.2C11.4 13.8 8.8 6.4 11.4 4.1C13.8 2.0 17.5 6.8 18.9 14.8"
        fill="#FFFFFF"
        stroke="#1D1517"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.4 15.8C12.7 12.6 11.4 7.7 12.6 6.7C13.9 5.7 16.0 9.4 16.8 14.4"
        fill="#F6A6BA"
      />
      <path
        d="M25.4 18.2C28.6 13.8 31.2 6.4 28.6 4.1C26.2 2.0 22.5 6.8 21.1 14.8"
        fill="#FFFFFF"
        stroke="#1D1517"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25.6 15.8C27.3 12.6 28.6 7.7 27.4 6.7C26.1 5.7 24.0 9.4 23.2 14.4"
        fill="#F6A6BA"
      />
      <path
        d="M8.2 26.2C8.2 19.8 13.2 15.6 20 15.6C26.8 15.6 31.8 19.8 31.8 26.2C31.8 33.1 26.8 37.8 20 37.8C13.2 37.8 8.2 33.1 8.2 26.2Z"
        fill="#FFFFFF"
        stroke="#1D1517"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <ellipse cx="12.7" cy="29.0" rx="2.3" ry="1.4" fill="#FBD0DC" />
      <ellipse cx="27.3" cy="29.0" rx="2.3" ry="1.4" fill="#FBD0DC" />
      <circle cx="15.0" cy="25.8" r="1.45" fill="#1D1517" />
      <circle cx="25.0" cy="25.8" r="1.45" fill="#1D1517" />
      <ellipse cx="20" cy="28.1" rx="1.25" ry="0.85" fill="#F29CB2" />
      <path
        d="M17.9 30.1C18.5 31.1 19.6 31.0 20 30.2C20.4 31.0 21.5 31.1 22.1 30.1"
        stroke="#1D1517"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
