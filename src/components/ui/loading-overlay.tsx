"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "cn";

interface LoadingOverlayProps {
  /** Frasi da mostrare in rotazione durante il caricamento */
  messages?: string[];
  /** Intervallo in ms per cambiare frase (default: 3000) */
  messageInterval?: number;
  /** Testo fisso da mostrare invece delle frasi rotanti */
  staticMessage?: string;
  /** Dimensione dello spinner */
  size?: "sm" | "md" | "lg";
  /** Se true mostra un overlay full-screen, altrimenti inline */
  fullScreen?: boolean;
  /** Classe CSS aggiuntiva */
  className?: string;
  /** Titolo opzionale sopra lo spinner */
  title?: string;
}

const DEFAULT_MESSAGES = [
  "Caricamento in corso...",
  "Stiamo preparando i dati...",
  "Quasi pronto...",
  "Recupero informazioni...",
];

const SIZE_CLASSES = {
  sm: "size-6",
  md: "size-8",
  lg: "size-12",
};

export function LoadingOverlay({
  messages = DEFAULT_MESSAGES,
  messageInterval = 3000,
  staticMessage,
  size = "md",
  fullScreen = false,
  className,
  title,
}: LoadingOverlayProps) {
  const [currentMessageIndex, setCurrentMessageIndex] = React.useState(0);

  React.useEffect(() => {
    if (staticMessage || messages.length <= 1) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentMessageIndex((prev) => (prev + 1) % messages.length);
    }, messageInterval);

    return () => clearInterval(interval);
  }, [messages, messageInterval, staticMessage]);

  const displayMessage = staticMessage ?? messages[currentMessageIndex];

  const spinnerClass = cn(
    "animate-spin text-primary",
    SIZE_CLASSES[size],
  );

  const containerClass = cn(
    "flex flex-col items-center justify-center gap-4 text-center",
    fullScreen
      ? "fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
      : "py-12",
    className,
  );

  const contentClass = cn(
    "flex flex-col items-center justify-center gap-3",
    fullScreen ? "bg-card p-8 rounded-xl shadow-lg border max-w-sm mx-auto" : "",
  );

  return (
    <div className={containerClass} role="status" aria-live="polite" aria-busy="true">
      <div className={contentClass}>
        {title && (
          <h3 className="font-heading text-lg font-semibold text-foreground">
            {title}
          </h3>
        )}
        <Loader2 className={spinnerClass} aria-hidden="true" />
        <p className="text-sm text-muted-foreground animate-pulse">{displayMessage}</p>
      </div>
    </div>
  );
}

export function PageLoadingFallback({
  messages,
  messageInterval,
  size = "lg",
  title,
}: Omit<LoadingOverlayProps, "fullScreen" | "className">) {
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-3">
      <LoadingOverlay
        messages={messages}
        messageInterval={messageInterval}
        size={size}
        title={title}
        fullScreen={false}
      />
    </div>
  );
}