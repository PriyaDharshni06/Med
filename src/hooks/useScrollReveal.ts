import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Hook to animate an element on scroll entry using GSAP ScrollTrigger.
 */
export function useScrollReveal(
  options: {
    x?: number;
    y?: number;
    opacity?: number;
    scale?: number;
    duration?: number;
    ease?: string;
    delay?: number;
    start?: string;
    end?: string;
    toggleActions?: string;
    once?: boolean;
  } = {},
  deps: unknown[] = []
) {
  const ref = useRef<HTMLDivElement>(null);

  const {
    x = 0,
    y = 50,
    opacity = 0,
    scale = 1,
    duration = 0.8,
    ease = 'power3.out',
    delay = 0,
    start = 'top 85%',
    end = 'bottom 20%',
    toggleActions = 'play none none reverse',
    once = true,
  } = options;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        node,
        { opacity, y, x, scale },
        {
          opacity: 1,
          y: 0,
          x: 0,
          scale: 1,
          duration,
          ease,
          delay,
          scrollTrigger: {
            trigger: node,
            start,
            end,
            toggleActions,
            once,
          },
        }
      );
    });

    return () => ctx.revert();
  }, deps);

  return ref;
}

export default useScrollReveal;