import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react-native';
import { Colors, Radii, Shadows, Spacing } from '@/theme';
import { BodyText } from './AppText';

export type ToastType = 'success' | 'error' | 'info';

interface ToastMessage {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [opacity]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ id: Date.now(), type, message });
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
      timerRef.current = setTimeout(dismiss, 3200);
    },
    [dismiss, opacity]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const icon =
    toast?.type === 'success' ? (
      <CheckCircle2 size={18} color={Colors.success} />
    ) : toast?.type === 'error' ? (
      <XCircle size={18} color={Colors.destructive} />
    ) : (
      <Info size={18} color={Colors.goldLight} />
    );

  const borderColor =
    toast?.type === 'success'
      ? Colors.successBorder
      : toast?.type === 'error'
        ? Colors.destructiveBorder
        : Colors.goldBorder;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.wrapper, { opacity }]}
        >
          <View
            style={[
              styles.toast,
              {
                backgroundColor:
                  toast.type === 'success'
                    ? Colors.successBg
                    : toast.type === 'error'
                      ? Colors.destructiveBg
                      : Colors.obsidian,
                borderColor,
              },
            ]}
          >
            {icon}
            <BodyText
              variant="bodySmall"
              color={toast.type === 'info' ? Colors.onDark : Colors.ink}
              style={styles.text}
            >
              {toast.message}
            </BodyText>
            <Pressable onPress={dismiss} hitSlop={8}>
              <X
                size={16}
                color={toast.type === 'info' ? Colors.onDarkMuted : Colors.stone}
              />
            </Pressable>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.base,
    right: Spacing.base,
    bottom: Platform.OS === 'ios' ? 98 : 78,
    zIndex: 999,
    alignItems: 'center',
  },
  toast: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    ...Shadows.elevated,
  },
  text: {
    flex: 1,
  },
});
