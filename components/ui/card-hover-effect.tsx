"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

// Adapted from Aceternity UI's Card Hover Effect by Manu Arora.
export function CardHoverEffect<T extends { id: string }>({
  items, renderCard, className, onSelect, selectedId,
}: {
  items: T[];
  renderCard: (item: T, index: number) => ReactNode;
  className?: string;
  onSelect: (id: string) => void;
  selectedId?: string;
}) {
  const layoutId = useId();
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  return (
    <div className={className}>
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          className="card-hover-button"
          aria-pressed={selectedId === undefined ? undefined : item.id === selectedId}
          onClick={() => onSelect(item.id)}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") setHovered(item.id);
          }}
          onPointerLeave={() => setHovered(null)}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) setFocused(item.id);
          }}
          onBlur={() => setFocused(null)}
        >
          <AnimatePresence>
            {!reduceMotion && (hovered ?? focused) === item.id && (
              <motion.span
                aria-hidden="true"
                className="card-hover-highlight"
                layoutId={layoutId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            )}
          </AnimatePresence>
          {renderCard(item, index)}
        </button>
      ))}
    </div>
  );
}
