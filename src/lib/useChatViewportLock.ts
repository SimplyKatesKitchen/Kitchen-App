import { useEffect } from 'react';

/**
 * Keeps full-screen / slide-over chat drawers pinned cleanly inside the visible
 * viewport above the iOS / Android virtual keyboard via CSS custom properties
 * (`--chat-vv-top`, `--chat-vv-height`) and prevents background page scroll.
 */
export function useChatViewportLock(open: boolean): void {
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;

    const root = document.documentElement;
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        root.style.setProperty('--chat-vv-top', '0px');
        root.style.setProperty('--chat-vv-height', `${window.innerHeight}px`);
        return;
      }
      root.style.setProperty('--chat-vv-top', `${Math.max(0, Math.round(vv.offsetTop))}px`);
      root.style.setProperty('--chat-vv-height', `${Math.max(260, Math.round(vv.height))}px`);
    };

    syncViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      root.style.removeProperty('--chat-vv-top');
      root.style.removeProperty('--chat-vv-height');
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, [open]);
}
