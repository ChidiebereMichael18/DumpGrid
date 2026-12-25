export function DumpGridLogo({ size = 32, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#ffffff" />
      <rect x="6" y="6" width="8.75" height="11.75" rx="2.2" fill="#0c0c0e" />
      <rect x="6" y="20" width="8.75" height="6" rx="2.2" fill="#52525b" />
      <rect x="17.25" y="6" width="8.75" height="6" rx="2.2" fill="#52525b" />
      <rect x="17.25" y="14.25" width="8.75" height="11.75" rx="2.2" fill="#0c0c0e" />
    </svg>
  );
}
