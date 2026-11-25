import React from 'react';
import { MessageSquare } from 'lucide-react';

export default function MessagesPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-full bg-surface-muted border border-border flex items-center justify-center text-text-primary mb-4">
        <MessageSquare size={28} />
      </div>
      <h1 className="text-lg font-bold text-text-primary">Direct Messages</h1>
      <p className="text-xs text-text-muted max-w-xs mt-1">
        Direct messages are planned for phase 2. The database and authentication structure are already prepared for private messaging.
      </p>
    </div>
  );
}
