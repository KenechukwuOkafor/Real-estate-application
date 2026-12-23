"use client";

import { useEffect, useState } from "react";

type ListingActionBarProps = {
  duration: string;
  price: string;
  targetId: string;
};

/**
 * Price and the one action, always in reach of a thumb.
 *
 * It stands down once the request card itself is on screen: two buttons with
 * the same words, one of which only scrolls to the other, is a trap.
 */
export function ListingActionBar({
  duration,
  price,
  targetId,
}: ListingActionBarProps) {
  const [isTargetVisible, setIsTargetVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);

    if (!target) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) =>
      setIsTargetVisible(entry.isIntersecting),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  if (isTargetVisible) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
        <p className="min-w-0 leading-tight">
          <span className="block text-lg font-bold tracking-tight">{price}</span>
          <span className="block text-sm text-subtle">{duration}</span>
        </p>
        <a
          className="flex h-12 shrink-0 items-center rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
          href={`#${targetId}`}
        >
          Request inspection
        </a>
      </div>
    </div>
  );
}
