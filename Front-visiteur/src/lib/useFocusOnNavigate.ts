
import { useEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

/** À chaque changement de page, le focus passe au contenu. */
export function useFocusOnNavigate(
  ref: RefObject<HTMLElement | null>
) {
  const { pathname } = useLocation();
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;

    previous.current = pathname;

    ref.current?.focus({ preventScroll: false });
    window.scrollTo?.({ top: 0 });
  }, [pathname, ref]);
}
