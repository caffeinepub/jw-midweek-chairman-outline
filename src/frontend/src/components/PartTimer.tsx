import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { TimerData } from "../types/meeting";

interface PartTimerProps {
  partKey: string;
  durationMinutes: number;
  timer: TimerData;
  onStart: (partKey: string) => void;
  onPause: (partKey: string) => void;
  onReset: (partKey: string) => void;
}

export function formatTime(totalSeconds: number): string {
  const isNegative = totalSeconds < 0;
  const abs = Math.abs(totalSeconds);
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  const formatted = `${m}:${s.toString().padStart(2, "0")}`;
  return isNegative ? `-${formatted}` : formatted;
}

type TimerColorKey = "idle" | "running" | "warning" | "over";

function getTimerColorKey(timer: TimerData): TimerColorKey {
  if (timer.state === "idle") return "idle";
  if (timer.remainingSeconds < 0) return "over";
  if (timer.remainingSeconds < 60) return "warning";
  return "running";
}

const timerBg: Record<TimerColorKey, string> = {
  idle: "bg-muted/60",
  running: "bg-timer-running/10",
  warning: "bg-timer-warning/10",
  over: "bg-timer-over/12",
};

const timerText: Record<TimerColorKey, string> = {
  idle: "timer-idle",
  running: "timer-running",
  warning: "timer-warning",
  over: "timer-over",
};

export default function PartTimer({
  partKey,
  durationMinutes,
  timer,
  onStart,
  onPause,
  onReset,
}: PartTimerProps) {
  const colorKey = getTimerColorKey(timer);
  const isRunning = timer.state === "running";
  const isOver = timer.remainingSeconds < 0;

  return (
    <div className="flex items-center gap-2.5">
      {/* Timer pill — the hero element */}
      <div
        className={cn(
          "flex items-center justify-center rounded-lg px-3 py-1.5 min-w-[7rem] transition-colors duration-300",
          timerBg[colorKey],
        )}
      >
        <div
          className={cn(
            "font-timer text-[2rem] font-bold leading-none tabular-nums transition-colors duration-300",
            timerText[colorKey],
            isOver && isRunning && "animate-timer-blink",
          )}
          aria-live="polite"
          aria-atomic="true"
          aria-label={`Timer: ${formatTime(timer.remainingSeconds)}`}
        >
          {formatTime(timer.remainingSeconds)}
        </div>
        {isOver && (
          <span
            className={cn(
              "ml-1.5 text-[9px] font-bold uppercase tracking-widest self-end mb-0.5 font-sans",
              timerText[colorKey],
            )}
          >
            OVER
          </span>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-1">
        {isRunning ? (
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8 rounded-lg border-timer-running/40 text-timer-running hover:bg-timer-running/10 hover:border-timer-running/60"
            onClick={() => onPause(partKey)}
            type="button"
            aria-label="Pause timer"
          >
            <Pause className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button
            size="icon"
            className={cn(
              "h-8 w-8 rounded-lg border-0 shadow-xs",
              isOver
                ? "bg-timer-over hover:bg-timer-over/90 text-white"
                : "bg-timer-running hover:bg-timer-running/90 text-white",
            )}
            onClick={() => onStart(partKey)}
            type="button"
            aria-label="Start timer"
          >
            <Play className="h-3.5 w-3.5 fill-white" />
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-lg text-muted-foreground/40 hover:text-muted-foreground"
          onClick={() => onReset(partKey)}
          type="button"
          aria-label="Reset timer"
        >
          <RotateCcw className="h-3 w-3" />
        </Button>
      </div>

      {/* Duration label */}
      <span className="text-[11px] text-muted-foreground/60 font-timer tabular-nums shrink-0 leading-none">
        {durationMinutes}m
      </span>
    </div>
  );
}
