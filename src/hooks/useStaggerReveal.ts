import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Hook to stagger-reveal child elements on scroll entry.
 * @param parentRef - Ref to the parent container
 * @param selector - CSS selector for child elements to stagger
 * @param options - GSAP vars
 */
export function useStaggerReveal(
  selector: string,
  options: {
    y?: number;
    opacity?: number;
    duration?: number;
    ease?: string;
    stagger?: number;
    delay?: number;
    start?: string;
    once?: boolean;
  } = {},
  deps: unknown[] = []
) {
  const parentRef = useRef<HTMLDivElement>(null);

  const {
    y = 40,
    opacity = 0,
    duration = 0.6,
    ease = 'power2.out',
    stagger = 0.1,
    delay = 0,
    start = 'top 85%',
    once = true,
  } = options;

  useEffect(() => {
    const node = parentRef.current;
    if (!node) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        node.querySelectorAll<HTMLElement>(selector),
        { opacity, y },
        {
          opacity: 1,
          y: 0,
          duration,
          ease,
          stagger,
          delay,
          scrollTrigger: {
            trigger: node,
            start,
            toggleActions: 'play none none reverse',
            once,
          },
        }
      );
    });

    return () => ctx.revert();
  }, deps);

  return parentRef;
}

export default useStaggerReveal;
