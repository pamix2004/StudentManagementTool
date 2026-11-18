"use client";

// Client component, because it has a click handler and shows the result of the request.
import { useState } from "react";
import { sendActivationMailAction } from "@/app/send-activation-mail/actions";

type SendState = "idle" | "sending" | "sent" | "error";

export default function SendActivationMailButton() {
  const [sendState, setSendState] = useState<SendState>("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");

  async function handleClick(): Promise<void> {
    setSendState("sending");
    try {
      const result = await sendActivationMailAction();
      if (result.ok) {
        setSendState("sent");
      } else {
        setErrorMessage(result.message);
        setSendState("error");
      }
    } catch {
      setErrorMessage("Could not reach the server. Is it running?");
      setSendState("error");
    }
  }

  let statusMessage = null;
  if (sendState === "sent") {
    statusMessage = <p className="mt-2 text-sm text-green-700">Activation email sent. Check your inbox.</p>;
  } else if (sendState === "error") {
    statusMessage = <p className="mt-2 text-sm text-red-700">{errorMessage}</p>;
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleClick}
        disabled={sendState === "sending"}
        className="text-sm text-accent underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
      >
        Send the activation email again
      </button>
      {statusMessage}
    </div>
  );
}
