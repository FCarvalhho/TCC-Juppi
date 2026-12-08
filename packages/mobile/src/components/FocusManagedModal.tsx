import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { Modal, Platform } from 'react-native';

type Props = ComponentProps<typeof Modal>;

export function FocusManagedModal({ visible = false, onDismiss, ...props }: Props) {
  const [shown, setShown] = useState(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const visibleRef = useRef(visible);
  useLayoutEffect(() => {
    visibleRef.current = visible;
    if (Platform.OS !== 'web') return;
    if (visible) {
      const active = document.activeElement;
      previousFocus.current = active instanceof HTMLElement ? active : null;
      previousFocus.current?.blur();
    }
    const frame = requestAnimationFrame(() => setShown(visible));
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  return <Modal {...props} visible={Platform.OS === 'web' ? shown : visible} onDismiss={() => {
    onDismiss?.();
    if (Platform.OS !== 'web' || visibleRef.current) return;
    const previous = previousFocus.current;
    previousFocus.current = null;
    requestAnimationFrame(() => {
      if (!visibleRef.current && previous?.isConnected) previous.focus();
    });
  }} />;
}
