"use client";

import { ReactNode, useEffect, useRef } from "react";

// A centered dialog over a dimmed page. The native <dialog> element already handles
// Escape, keeps keyboard focus inside the dialog and makes the page behind it inert.
export default function Modal({
  titleId,
  onClose,
  children,
  customTailwind
}: {
  // id of the heading inside children, so screen readers announce the dialog by its title.
  titleId: string;
  onClose: () => void;
  children: ReactNode;
  // Optional extra Tailwind classes for the <dialog> element. Most dialogs do not pass any.
  customTailwind?: string;
}) {
  let extraClasses = "";
  if (customTailwind !== undefined) {
    extraClasses = customTailwind;
  }

  const dialogRef = useRef<HTMLDialogElement>(null);
  // Set when a press starts on the backdrop, so selecting text inside the dialog and
  // releasing the mouse outside of it does not close the dialog.
  const pressedOnBackdrop = useRef(false);

  // showModal() only exists on the DOM element, so it is called once the dialog is mounted.
  // The open check matters in development, where React runs effects twice.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Fired by Escape. The parent then unmounts this component.
      onClose={onClose}
      // Clicks on the dimmed backdrop have the dialog itself as their target.
      onPointerDown={(e) => (pressedOnBackdrop.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (pressedOnBackdrop.current && e.target === e.currentTarget) onClose();
      }}
      className={`${extraClasses} m-auto w-[calc(100%-2rem)] max-w-lg rounded-md border border-peach bg-cream p-0 text-stone-800 shadow-lg backdrop:bg-stone-900/30 motion-safe:animate-[modal-in_150ms_ease-out] motion-safe:backdrop:animate-[fade-in_150ms_ease-out]`}
    >
      <div className="max-h-[85dvh] overflow-y-auto p-4">{children}</div>
    </dialog>
  );
}
