import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [password, setPassword] = useState('');
  const resolverRef = useRef(null);

  // requirePassword: this impactful action needs the acting user to re-enter
  // their own account password (step-up auth), verified server-side alongside
  // the request itself. Resolves to the password string instead of `true`.
  const confirm = useCallback(
    ({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, requirePassword = false }) => {
      return new Promise((resolve) => {
        resolverRef.current = resolve;
        setPassword('');
        setDialog({ title, message, confirmLabel, cancelLabel, danger, requirePassword });
      });
    },
    []
  );

  function resolve(result) {
    resolverRef.current?.(result);
    resolverRef.current = null;
    setDialog(null);
    setPassword('');
  }

  function handleConfirmClick() {
    if (dialog.requirePassword) {
      if (!password) return;
      resolve(password);
    } else {
      resolve(true);
    }
  }

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {dialog && (
        <div className="modal-overlay" role="presentation" onClick={() => resolve(false)}>
          <div
            className="modal-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
            onClick={(e) => e.stopPropagation()}
          >
            {dialog.title && <h3 id="confirm-dialog-title">{dialog.title}</h3>}
            <p id="confirm-dialog-message" className="muted">{dialog.message}</p>
            {dialog.requirePassword && (
              <div className="form-row">
                <label htmlFor="confirm-dialog-password">Confirm your password</label>
                <input
                  id="confirm-dialog-password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleConfirmClick()}
                />
              </div>
            )}
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="button" className="btn" onClick={() => resolve(false)}>
                {dialog.cancelLabel}
              </button>
              <button
                type="button"
                className={dialog.danger ? 'btn btn-danger' : 'btn btn-primary'}
                onClick={handleConfirmClick}
                disabled={dialog.requirePassword && !password}
                autoFocus={!dialog.requirePassword}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx.confirm;
}
