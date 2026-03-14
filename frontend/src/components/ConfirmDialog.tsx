interface ConfirmDialogProps {
  isOpen: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  message,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div
      className='modal-overlay'
      onClick={onCancel}
    >
      <div
        className='confirm-card'
        onClick={(e) => e.stopPropagation()}
      >
        <p>{message}</p>
        <div className='form-actions'>
          <button
            type='button'
            className='btn-secondary'
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type='button'
            className='btn-danger'
            onClick={onConfirm}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
