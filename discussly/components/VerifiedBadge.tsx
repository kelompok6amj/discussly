import { BadgeCheck } from 'lucide-react';

export default function VerifiedBadge({ className = '' }: { className?: string }) {
  return (
    <BadgeCheck
      size={14}
      className={`shrink-0 text-[var(--accent)] ${className}`}
      aria-label="Terverifikasi"
    />
  );
}
