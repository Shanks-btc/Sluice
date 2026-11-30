"use client";
// A short notice at the foot of the screen, read out politely by a screen reader and gone after a few seconds. It only ever repeats
// something the page also shows. Without a provider (a component rendered by itself) the call does nothing.
import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { ReactNode } from "react";

type Notify = (message: string) => void;

const ToastContext = createContext<Notify>(() => undefined);

export const useToast = (): Notify => useContext(ToastContext);

export const TOAST_MS = 4_000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Array<{ id: number; message: string }>>([]);
  const next = useRef(0);
  const notify = useCallback((message: string) => {
    next.current += 1;
    const id = next.current;
    setToasts((list) => [...list.slice(-2), { id, message }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), TOAST_MS);
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className="toast">
            {t.message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
