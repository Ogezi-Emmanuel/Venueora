import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FlashStack: React.FC = () => {
  const { flashes, dismissFlash } = useApp();

  if (flashes.length === 0) return null;

  return (
    <div className="flash-stack" role="status" aria-live="polite">
      {flashes.map((flash) => (
        <div key={flash.id} className={`alert alert--${flash.type}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {flash.type === 'success' && <CheckCircle2 className="icon icon--sm" aria-hidden="true" />}
            {(flash.type === 'danger' || flash.type === 'warning') && (
              <AlertCircle className="icon icon--sm" aria-hidden="true" />
            )}
            {flash.type === 'info' && <Info className="icon icon--sm" aria-hidden="true" />}
            <span>{flash.message}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => dismissFlash(flash.id)}
            aria-label="Dismiss notification"
            style={{ padding: '4px', minWidth: 'auto' }}
          >
            <X className="icon icon--sm" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
};
