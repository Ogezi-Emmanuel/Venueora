import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmDialog, closeConfirm } = useApp();
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (confirmDialog) {
      cancelRef.current?.focus();
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          closeConfirm();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, [confirmDialog, closeConfirm]);

  if (!confirmDialog) return null;

  const handleConfirm = () => {
    const cb = confirmDialog.onConfirm;
    closeConfirm();
    void cb();
  };

  return (
    <div
      className="confirm-dialog-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeConfirm();
      }}
    >
      <div
        id="venueora-confirm-dialog"
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="venueora-confirm-title"
        aria-describedby="venueora-confirm-message"
      >
        <h3 id="venueora-confirm-title" className="confirm-dialog__title">
          {confirmDialog.title || 'Confirm action'}
        </h3>
        <p id="venueora-confirm-message" className="confirm-dialog__msg">
          {confirmDialog.message}
        </p>
        <div className="confirm-dialog__actions">
          <button
            ref={cancelRef}
            type="button"
            className="btn btn-secondary btn-sm"
            id="venueora-confirm-cancel"
            onClick={closeConfirm}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`btn btn-sm ${
              confirmDialog.variant === 'danger' ? 'btn-danger' : 'btn-primary'
            }`}
            id="venueora-confirm-approve"
            onClick={handleConfirm}
          >
            {confirmDialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};
