import { useEffect, useRef } from 'react';

export default function Dialog({
  open,
  variant = 'info',
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  if (!open) return null;

  const isConfirm = variant === 'confirm' || variant === 'danger';

  return (
    <dialog
      ref={ref}
      className={`dialog dialog-${variant}`}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-body">
        <div className="dialog-head">
          <span className={`dialog-badge dialog-badge-${variant}`} aria-hidden="true">
            {variant === 'success' && '✓'}
            {variant === 'error' && '!'}
            {variant === 'danger' && '×'}
            {variant === 'confirm' && '?'}
            {variant === 'info' && 'i'}
          </span>
          <h2 id="dialog-title">{title}</h2>
        </div>
        <p className="dialog-message">{message}</p>
        <div className="dialog-actions">
          {isConfirm ? (
            <>
              <button type="button" className="btn-secondary" onClick={onClose}>
                {cancelLabel}
              </button>
              <button
                type="button"
                className={variant === 'danger' ? 'btn-danger' : 'button'}
                onClick={() => onConfirm?.()}
                autoFocus
              >
                {confirmLabel}
              </button>
            </>
          ) : (
            <button type="button" className="button" onClick={onClose} autoFocus>
              OK
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
