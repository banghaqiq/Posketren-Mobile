import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType>({
  showToast: () => {},
});

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const insets = useSafeAreaInsets();

  const removeToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      const timer = setTimeout(() => {
        removeToast(id);
      }, 3500);
      timersRef.current.set(id, timer);
    },
    [removeToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const getColors = (type: ToastType) => {
    switch (type) {
      case 'success':
        return { bg: '#ecfdf5', border: '#6ee7b7', text: '#065f46', icon: '#059669' };
      case 'error':
        return { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b', icon: '#dc2626' };
      case 'warning':
        return { bg: '#fffbeb', border: '#fcd34d', text: '#92400e', icon: '#d97706' };
      case 'info':
      default:
        return { bg: '#0f172a', border: '#334155', text: '#f8fafc', icon: '#60a5fa' };
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <View
        pointerEvents="box-none"
        style={[styles.container, { top: insets.top + 8 }]}
      >
        {toasts.map((toast) => {
          const c = getColors(toast.type);
          return (
            <View
              key={toast.id}
              style={[
                styles.toastCard,
                { backgroundColor: c.bg, borderColor: c.border },
              ]}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 size={18} color={c.icon} />
              ) : toast.type === 'error' || toast.type === 'warning' ? (
                <AlertCircle size={18} color={c.icon} />
              ) : (
                <Info size={18} color={c.icon} />
              )}
              <Text style={[styles.toastText, { color: c.text }]} numberOfLines={3}>
                {toast.message}
              </Text>
              <Pressable
                onPress={() => removeToast(toast.id)}
                hitSlop={10}
                accessibilityLabel="Tutup notifikasi"
              >
                <X size={16} color={c.text} />
              </Pressable>
            </View>
          );
        })}
      </View>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    gap: 8,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  toastText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
});
