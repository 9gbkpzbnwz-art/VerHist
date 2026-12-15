import { useEffect, type RefObject } from 'react';

const REVEAL_ATTRIBUTE = 'data-vh-observed';

function revealElement(el: HTMLElement, delayMs = 0) {
  el.style.transitionDelay = delayMs > 0 ? `${delayMs}ms` : '';
  el.classList.add('vh-scroll-ready', 'vh-scroll-visible');
  el.classList.remove('vh-scroll-pending');

  const cleanupDelay = 680 + delayMs;
  window.setTimeout(() => {
    el.style.transitionDelay = '';
    el.style.willChange = 'auto';
  }, cleanupDelay);
}

function collectTargets(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(
      'section, article, .grid > div, .grid > button, [data-vh-reveal]',
    ),
  );

  const selected: HTMLElement[] = [];
  const selectedSet = new Set<HTMLElement>();

  for (const el of candidates) {
    if (el.closest('[role="dialog"], header, footer, svg')) continue;
    // Skip large wrapper sections that contain cards/articles/grids so individual cards animate on scroll
    if (el.tagName === 'SECTION') {
      const nestedArticles = el.querySelectorAll('article');
      const largeGrid = Array.from(el.querySelectorAll('.grid')).some(
        (g) => g.children.length >= 3,
      );
      if (nestedArticles.length >= 2 || largeGrid) {
        continue;
      }
    }
    // Skip tiny nested divs inside an already-selected card or article
    let ancestor = el.parentElement;
    let hasSelectedAncestor = false;
    while (ancestor && ancestor !== container) {
      if (selectedSet.has(ancestor)) {
        hasSelectedAncestor = true;
        break;
      }
      ancestor = ancestor.parentElement;
    }
    if (hasSelectedAncestor) continue;

    selectedSet.add(el);
    selected.push(el);
  }

  return selected;
}

export function useScrollReveal(
  containerRef: RefObject<HTMLElement | null>,
  triggerKey: string,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      return;
    }

    let staggerCounter = 0;
    let lastRevealTick = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        const now = performance.now();
        if (now - lastRevealTick > 140) {
          staggerCounter = 0;
        }
        lastRevealTick = now;

        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          observer.unobserve(el);
          const delay = Math.min(staggerCounter, 4) * 55;
          staggerCounter += 1;
          revealElement(el, delay);
        }
      },
      {
        rootMargin: '0px 0px -28px 0px',
        threshold: 0.03,
      },
    );

    const scan = () => {
      const viewportThreshold = window.innerHeight * 0.94;
      const targets = collectTargets(container);

      for (const el of targets) {
        const rect = el.getBoundingClientRect();
        if (el.getAttribute(REVEAL_ATTRIBUTE) === triggerKey) {
          if (el.classList.contains('vh-scroll-pending') && rect.top < viewportThreshold) {
            observer.unobserve(el);
            revealElement(el);
          }
          continue;
        }
        el.setAttribute(REVEAL_ATTRIBUTE, triggerKey);

        // Elements already in or above the viewport reveal cleanly via vh-section-enter without flicker
        if (rect.top < viewportThreshold) {
          el.classList.remove('vh-scroll-pending');
          continue;
        }

        el.classList.add('vh-scroll-ready', 'vh-scroll-pending');
        el.classList.remove('vh-scroll-visible');
        observer.observe(el);
      }
    };

    // Initial scan after layout settles
    const rafId = window.requestAnimationFrame(scan);

    // Watch for sub-tab changes, filters, or accordions inside the active view
    let mutRafId = 0;
    const mutationObserver = new MutationObserver(() => {
      if (mutRafId) window.cancelAnimationFrame(mutRafId);
      mutRafId = window.requestAnimationFrame(scan);
    });
    mutationObserver.observe(container, { childList: true, subtree: true });

    // Safety scroll check: ensure anything scrolled into or past viewport never remains pending
    const onScrollSafety = () => {
      const pending = container.querySelectorAll<HTMLElement>('.vh-scroll-pending');
      if (pending.length === 0) return;
      const limit = window.innerHeight * 0.98;
      pending.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < limit) {
          observer.unobserve(el);
          revealElement(el, Math.min(idx, 3) * 45);
        }
      });
    };

    window.addEventListener('scroll', onScrollSafety, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (mutRafId) window.cancelAnimationFrame(mutRafId);
      observer.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('scroll', onScrollSafety);
    };
  }, [containerRef, triggerKey]);
}
