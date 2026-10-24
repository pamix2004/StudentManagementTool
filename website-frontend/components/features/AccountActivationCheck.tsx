"use client";

import { useEffect, useState, type ReactNode } from "react";
import { refreshTokenAction, type RefreshTokenState } from "@/app/refresh-token/actions";

export default function AccountActivationCheck({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RefreshTokenState | null>(null);

  useEffect(() => {
    let cancelled = false;

    refreshTokenAction()
      .then((result) => {
        if (cancelled) return;
        if (result.status === "refreshed") {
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
    return <p className="text-lg text-stone-600">Checking your account...</p>;
  }

  if (state.status === "error") {
    return <p className="text-lg text-red-700">{state.message}</p>;
  }

  return <>{children}</>;
}
