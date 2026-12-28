import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useDismiss } from '../../hooks/useDismiss';

const Drawer = ({ title, onClose, children }) => {
  const panel = useRef(null);
  const closeButton = useRef(null);
  useDismiss(panel, true, onClose);

  useEffect(() => {
    const opener = document.activeElement;
    closeButton.current.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      opener?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-ink/50">
      <div ref={panel} role="dialog" aria-modal="true" aria-label={title} className="flex h-full w-[min(22rem,88vw)] flex-col bg-white">
        <div className="flex items-center justify-between border-b border-line py-3 pl-5 pr-3">
          <h2 className="text-xl font-bold">{title}</h2>
          <button ref={closeButton} type="button" onClick={onClose} className="icon-btn" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
      </div>
    </div>
  );
};

export default Drawer;
