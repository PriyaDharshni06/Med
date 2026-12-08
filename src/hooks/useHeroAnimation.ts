import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * Hook to animate hero section elements on mount (entrance animation).
 */
export function useHeroAnimation(deps: unknown[] = []) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.from(titleRef.current, {
        opacity: 0,
        y: 40,
        duration: 0.8,
        ease: 'power3.out',
      })
        .from(
          subtitleRef.current,
          { opacity: 0, y: 30, duration: 0.6, ease: 'power3.out' },
          '-=0.4'
        )
        .from(
          descRef.current,
          { opacity: 0, y: 30, duration: 0.6, ease: 'power3.out' },
          '-=0.3'
        )
        .from(
          buttonsRef.current,
          { opacity: 0, y: 20, duration: 0.5, ease: 'power2.out' },
          '-=0.2'
        )
        .from(
          imageRef.current,
          { opacity: 0, scale: 0.95, duration: 1, ease: 'power3.out' },
          '-=0.6'
        );
    });

    return () => ctx.revert();
  }, deps);

  return { titleRef, subtitleRef, descRef, buttonsRef, imageRef };
}

export default useHeroAnimation;
