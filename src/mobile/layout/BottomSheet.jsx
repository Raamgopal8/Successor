import React, { useEffect } from "react";

export default function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxHeightClass = "max-h-[88dvh]",
}) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg bg-surface-container-lowest rounded-t-3xl shadow-2xl border-t border-outline-variant/20 flex flex-col animate-sheet-up ${maxHeightClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-outline-variant/50" />
        </div>

        {/* Sheet Header */}
        {(title || onClose) && (
          <div className="flex items-center justify-between px-5 py-3 border-b border-outline-variant/15 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2 className="font-['Plus_Jakarta_Sans'] text-base font-bold text-on-surface truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-on-surface-variant truncate mt-0.5">{subtitle}</p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="touch-target flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high active:scale-95 transition-all -mr-2"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            )}
          </div>
        )}

        {/* Scrollable Sheet Content */}
        <div className="overflow-y-auto px-5 py-4 pb-safe flex-1">{children}</div>
      </div>
    </div>
  );
}
