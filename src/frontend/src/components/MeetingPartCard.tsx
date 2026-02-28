import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  MessageSquare,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import type { Part } from "../backend.d";
import type { TimerData } from "../types/meeting";
import { getSectionInfo } from "../types/meeting";
import PartTimer from "./PartTimer";

interface MeetingPartCardProps {
  part: Part;
  isActive: boolean;
  timer: TimerData;
  onTimerStart: (partKey: string) => void;
  onTimerPause: (partKey: string) => void;
  onTimerReset: (partKey: string) => void;
  onPublisherChange: (id: bigint, value: string) => void;
  onPublisherBlur: (part: Part) => void;
  onNotesChange: (id: bigint, value: string) => void;
  onNotesBlur: (part: Part) => void;
  onFeedbackChange: (id: bigint, value: string) => void;
  onFeedbackBlur: (part: Part) => void;
}

export default function MeetingPartCard({
  part,
  isActive,
  timer,
  onTimerStart,
  onTimerPause,
  onTimerReset,
  onPublisherChange,
  onPublisherBlur,
  onNotesChange,
  onNotesBlur,
  onFeedbackChange,
  onFeedbackBlur,
}: MeetingPartCardProps) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const partKey = part.id.toString();
  const durationMinutes = Number(part.durationMinutes);
  const sectionInfo = getSectionInfo(part.section);

  const hasNotes = part.notes.trim().length > 0;
  const hasFeedback = part.feedback.trim().length > 0;

  return (
    <div
      className={cn(
        "rounded-xl border-l-[3px] border border-border bg-card transition-all duration-200 overflow-hidden",
        sectionInfo.accentClass,
        isActive
          ? "active-part shadow-lift"
          : "shadow-xs hover:shadow-card hover:border-border/80",
      )}
    >
      {/* ── Main content row ── */}
      <div className="px-4 pt-3.5 pb-3 flex flex-col sm:flex-row sm:items-start gap-3">
        {/* Left: title + publisher stacked — takes all available space */}
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          {/* Part title — primary hierarchy */}
          <div>
            <h3
              className={cn(
                "font-bold text-[15px] leading-snug font-display",
                isActive ? "text-foreground" : "text-foreground",
              )}
            >
              {part.partTitle}
            </h3>
            {isActive && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest mt-1 text-active-part-border">
                <span className="w-1.5 h-1.5 rounded-full bg-active-part-border animate-pulse inline-block" />
                Now Running
              </span>
            )}
          </div>

          {/* Publisher — secondary, clearly labelled */}
          <div className="flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
            <Input
              value={part.publisher}
              onChange={(e) => onPublisherChange(part.id, e.target.value)}
              onBlur={() => onPublisherBlur(part)}
              placeholder="Assign publisher…"
              className="h-7 text-xs py-0 border border-border/40 bg-muted/30 focus:bg-background focus:border-input placeholder:text-muted-foreground/40 transition-colors max-w-[200px]"
            />
          </div>
        </div>

        {/* Right: timer — anchored to right, vertically centred */}
        <div className="shrink-0 self-center sm:self-start sm:pt-1">
          <PartTimer
            partKey={partKey}
            durationMinutes={durationMinutes}
            timer={timer}
            onStart={onTimerStart}
            onPause={onTimerPause}
            onReset={onTimerReset}
          />
        </div>
      </div>

      {/* ── Expandable panels ── */}
      <div className="border-t border-border/30 divide-y divide-border/20">
        {/* Live Notes */}
        <DisclosureRow
          icon={<MessageSquare className="h-3.5 w-3.5 shrink-0" />}
          label="Live Notes"
          isOpen={notesOpen}
          hasDot={hasNotes && !notesOpen}
          dotColor="bg-timer-running"
          onToggle={() => setNotesOpen((o) => !o)}
        >
          <Textarea
            value={part.notes}
            onChange={(e) => onNotesChange(part.id, e.target.value)}
            onBlur={() => onNotesBlur(part)}
            placeholder="Take live notes during this part…"
            className="text-sm min-h-[90px] resize-y bg-background border-border/60 focus:border-ring focus-visible:ring-1 transition-colors"
          />
        </DisclosureRow>

        {/* Post-Meeting Feedback */}
        <DisclosureRow
          icon={<ClipboardList className="h-3.5 w-3.5 shrink-0" />}
          label="Post-Meeting Feedback"
          isOpen={feedbackOpen}
          hasDot={hasFeedback && !feedbackOpen}
          dotColor="bg-accent"
          onToggle={() => setFeedbackOpen((o) => !o)}
        >
          <Textarea
            value={part.feedback}
            onChange={(e) => onFeedbackChange(part.id, e.target.value)}
            onBlur={() => onFeedbackBlur(part)}
            placeholder="Post-meeting counsel or feedback for the publisher…"
            className="text-sm min-h-[90px] resize-y bg-background border-border/60 focus:border-ring focus-visible:ring-1 transition-colors"
          />
        </DisclosureRow>
      </div>
    </div>
  );
}

// ── Shared disclosure row ──────────────────────────────────────────────────────
interface DisclosureRowProps {
  icon: React.ReactNode;
  label: string;
  isOpen: boolean;
  hasDot: boolean;
  dotColor: string;
  onToggle: () => void;
  children: React.ReactNode;
}

function DisclosureRow({
  icon,
  label,
  isOpen,
  hasDot,
  dotColor,
  onToggle,
  children,
}: DisclosureRowProps) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={cn(
          "w-full flex items-center gap-2 px-4 py-2.5 text-left transition-colors",
          isOpen
            ? "bg-muted/30 text-foreground"
            : "text-muted-foreground hover:bg-muted/20 hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "transition-colors",
            isOpen ? "text-foreground" : "text-muted-foreground/60",
          )}
        >
          {icon}
        </span>
        <span className="text-xs font-semibold tracking-wide">{label}</span>
        {hasDot && (
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full ml-0.5 inline-block",
              dotColor,
            )}
            aria-label="Has content"
          />
        )}
        <span className="ml-auto text-muted-foreground/50">
          {isOpen ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </span>
      </button>
      {isOpen && <div className="px-4 pt-2 pb-3 bg-muted/10">{children}</div>}
    </div>
  );
}
