import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Bell } from 'lucide-react';

export interface ToastData {
  id: string;
  title: string;
  message?: string;
  icon?: React.ReactNode;
  sticky?: boolean;
}

interface ToastProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
  onHover?: () => void;
  onLeave?: () => void;
}

function ToastItem({ toast, onDismiss, onHover, onLeave }: ToastProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      className="bg-slate-900/95 backdrop-blur-md ring-2 ring-cyan-400/50 rounded-full px-5 py-4 shadow-[0_0_30px_rgba(34,211,238,0.6),0_0_60px_rgba(34,211,238,0.3)] max-w-sm mb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-sky-300/60"
    >
      <div className="flex items-start gap-3">
        {toast.icon && (
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="flex-shrink-0"
          >
            {toast.icon}
          </motion.div>
        )}
        <div className="flex-1 pt-0.5">
          <p className="text-base text-cyan-50 leading-relaxed font-bold drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">
            {toast.title}
          </p>
          {toast.message && (
            <p className="text-sm text-cyan-200/90 mt-1.5 drop-shadow-[0_0_4px_rgba(34,211,238,0.5)]">{toast.message}</p>
          )}
        </div>
        <button
          onClick={() => onDismiss(toast.id)}
          className="flex-shrink-0 text-cyan-300/60 hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-sky-300/60 rounded"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

interface ToastContainerProps {
  toasts: ToastData[];
  onDismiss: (id: string) => void;
  onReopen?: () => void;
  hasDismissed?: boolean;
}

export function ToastContainer({ toasts, onDismiss, onReopen, hasDismissed }: ToastContainerProps) {
  const [hoveredToast, setHoveredToast] = useState<string | null>(null);
  const timersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  useEffect(() => {
    // Clear all timers
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();

    // Set new timers for non-sticky toasts
    toasts.forEach((toast) => {
      if (!toast.sticky && hoveredToast !== toast.id) {
        const timer = setTimeout(() => {
          onDismiss(toast.id);
        }, 5000);
        timersRef.current.set(toast.id, timer);
      }
    });

    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, [toasts, hoveredToast, onDismiss]);

  // Clear timer when hovering
  const handleHover = (toastId: string) => {
    setHoveredToast(toastId);
    const timer = timersRef.current.get(toastId);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(toastId);
    }
  };

  const handleLeave = () => {
    setHoveredToast(null);
  };

  // Show max 2 toasts
  const visibleToasts = toasts.slice(0, 2);

  return (
    <div className="absolute top-6 left-6 z-50">
      <AnimatePresence>
        {visibleToasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={onDismiss}
            onHover={() => handleHover(toast.id)}
            onLeave={handleLeave}
          />
        ))}
      </AnimatePresence>
      
      {/* Bell icon to reopen dismissed toast */}
      {hasDismissed && toasts.length === 0 && (
        <motion.button
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          onClick={onReopen}
          className="mt-2 bg-white/6 backdrop-blur-md ring-1 ring-white/10 rounded-full p-2 text-cyan-300 hover:text-cyan-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-sky-300/60"
          aria-label="Show notifications"
        >
          <Bell className="w-4 h-4" />
        </motion.button>
      )}
    </div>
  );
}

// Simple toast manager
let toastIdCounter = 0;
let toastQueue: ToastData[] = [];
let listeners: Set<(toasts: ToastData[]) => void> = new Set();

export function useToast() {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [hasDismissed, setHasDismissed] = useState(false);
  const lastDismissedRef = useRef<ToastData | null>(null);

  useEffect(() => {
    const listener = (newToasts: ToastData[]) => {
      setToasts(newToasts);
    };
    listeners.add(listener);
    setToasts([...toastQueue]);

    return () => {
      listeners.delete(listener);
    };
  }, []);

  const show = (data: Omit<ToastData, 'id'>) => {
    const id = `toast-${toastIdCounter++}`;
    const newToast: ToastData = { ...data, id };
    toastQueue = [...toastQueue, newToast].slice(-2); // Max 2
    listeners.forEach((listener) => listener([...toastQueue]));
    setHasDismissed(false);
  };

  const dismiss = (id: string) => {
    const dismissed = toastQueue.find((t) => t.id === id);
    if (dismissed) {
      lastDismissedRef.current = dismissed;
      setHasDismissed(true);
    }
    toastQueue = toastQueue.filter((t) => t.id !== id);
    listeners.forEach((listener) => listener([...toastQueue]));
  };

  const reopen = () => {
    if (lastDismissedRef.current) {
      const newId = `toast-${toastIdCounter++}`;
      const restored: ToastData = { ...lastDismissedRef.current, id: newId };
      toastQueue = [restored];
      listeners.forEach((listener) => listener([...toastQueue]));
      setHasDismissed(false);
    }
  };

  return { toasts, show, dismiss, reopen, hasDismissed };
}

