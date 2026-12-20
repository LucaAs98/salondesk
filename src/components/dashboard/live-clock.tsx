"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { APP_LOCALE, DEFAULT_TIMEZONE } from "@/lib/config";

interface LiveClockProps {
  timeZone?: string;
}

function subscribeToSecond(onStoreChange: () => void) {
  const interval = setInterval(onStoreChange, 1000);
  return () => clearInterval(interval);
}

function getClientSecond() {
  return Math.floor(Date.now() / 1000);
}

function getServerSecond(): number | null {
  return null;
}

export function LiveClock({ timeZone = DEFAULT_TIMEZONE }: LiveClockProps) {
  const currentSecond = React.useSyncExternalStore(
    subscribeToSecond,
    getClientSecond,
    getServerSecond
  );

  if (currentSecond === null) {
    return (
      <div
        aria-hidden="true"
        className="h-8 w-36 animate-pulse rounded-lg bg-muted/60"
      />
    );
  }

  const now = new Date(currentSecond * 1000);

  const dateLabel = new Intl.DateTimeFormat(APP_LOCALE, {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(now);

  const timeLabel = new Intl.DateTimeFormat(APP_LOCALE, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);

  return (
    <div className="flex shrink-0 items-center gap-2 rounded-lg border bg-muted/40 px-2.5 py-1 text-xs">
      <Clock className="size-3.5 text-muted-foreground" />
      <span className="hidden font-medium capitalize text-muted-foreground sm:inline">
        {dateLabel}
      </span>
      <span className="hidden text-border sm:inline">·</span>
      <span className="font-semibold tabular-nums text-foreground">
        {timeLabel}
      </span>
    </div>
  );
}
