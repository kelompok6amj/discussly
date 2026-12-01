import React from 'react';
import Link from 'next/link';

const ENTITY_RE = /(#[\p{L}\p{N}_]{2,40}|@[a-zA-Z0-9_]{3,30})/gu;

/**
 * Renders post text with clickable #hashtags and @mentions.
 * Plain-text input, no HTML — safe by construction (no dangerouslySetInnerHTML).
 */
export default function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(ENTITY_RE);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (!part) return null;
        if (part.startsWith('#')) {
          return (
            <Link
              key={i}
              href={`/search?q=${encodeURIComponent(part)}`}
              className="text-accent-text hover:underline"
              onClick={e => e.stopPropagation()}
            >
              {part}
            </Link>
          );
        }
        if (part.startsWith('@')) {
          return (
            <Link
              key={i}
              href={`/u/${part.slice(1).toLowerCase()}`}
              className="text-accent-text hover:underline"
              onClick={e => e.stopPropagation()}
            >
              {part}
            </Link>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </span>
  );
}
