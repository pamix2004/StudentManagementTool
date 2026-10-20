"use client";

import { useEffect, useState, type ReactNode } from "react";
import { refreshTokenAction, type RefreshTokenState } from "@/app/refresh-token/actions";

/**
 * Tries to refresh the JWT once and shows `children` (the "not activated"
 * message) only if the account is really still not activated.
 *
 * Needs "use client" because the new token can only be stored in the cookie by
 * a Server Action, and that action has to be triggered from the browser.
 */
export default function AccountActivationCheck({ children }: { children: ReactNode }) {
  // null = still checking
  const [state, setState] = useState<RefreshTokenState | null>(null);

  // Empty dependency array: run the check once, when the forbidden page appears.
  useEffect(() => {
    let cancelled = false;

    refreshTokenAction()
      .then((result) => {
        if (cancelled) return;
        if (result.status === "refreshed") {
          // Full reload instead of router.refresh(): the forbidden screen only
          // goes away when the URL changes, so a soft refresh would keep showing it.
          window.location.reload();
          return;
        }
        setState(result);
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: "error", message: "Could not check your account. Please try again later." });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (state === null || state.status === "refreshed") {
    return <p className="text-lg text-slate-400">Checking your account...</p>;
  }

  if (state.status === "error") {
    return <p className="text-lg text-red-400">{state.message}</p>;
  }

  return <>{children}</>;
}
