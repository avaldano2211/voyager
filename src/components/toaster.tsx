"use client";

import { hideToast, useToast } from "@/lib/toast";

export function Toaster() {
  const toast = useToast();
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center p-4 print:hidden"
    >
      {toast && (
        <div className="pointer-events-auto flex max-w-full items-center gap-4 rounded-md bg-foreground py-2 pr-2 pl-4 text-background">
          <span className="min-w-0 py-1 break-words">{toast.text}</span>
          {toast.undo && (
            <button
              className="min-h-11 cursor-pointer rounded px-3 font-semibold underline"
              onClick={() => {
                hideToast();
                toast.undo?.();
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
