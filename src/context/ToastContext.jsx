import { createContext, useContext, useCallback } from 'react';
import { Toaster, toast } from 'sonner';

const ToastContext = createContext(null);

/**
 * ToastProvider powered by Sonner.
 * Keeps the legacy useToast() API ({ addToast, removeToast }) intact while providing
 * deduplicated, accessible notifications across the entire application.
 */
export function ToastProvider({ children }) {
  const removeToast = useCallback((id) => {
    if (id !== undefined) toast.dismiss(id);
    else toast.dismiss();
  }, []);

  const addToast = useCallback(({ id, title, description = '', tone = 'info', duration = 3800 }) => {
    const opts = {
      id: id ?? (tone === 'error' ? `err-${String(title || '').slice(0, 48)}` : undefined),
      description: description || undefined,
      duration,
    };
    if (tone === 'success') return toast.success(title, opts);
    if (tone === 'error') return toast.error(title, opts);
    if (tone === 'warning') return toast.warning(title, opts);
    return toast.info(title, opts);
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        visibleToasts={4}
        toastOptions={{
          className: 'font-sans text-sm',
        }}
      />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
