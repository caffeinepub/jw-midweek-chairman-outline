import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Heart,
  Loader2,
  LogOut,
  Plus,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { Meeting } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateMeeting,
  useDeleteMeeting,
  useGetMeetings,
} from "../hooks/useQueries";

interface MeetingsListProps {
  onSelectMeeting: (id: bigint) => void;
}

function formatDate(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateShort(dateStr: string): {
  month: string;
  day: number;
  year: number;
} {
  const d = new Date(`${dateStr}T12:00:00`);
  return {
    month: d.toLocaleDateString("en-US", { month: "short" }),
    day: d.getDate(),
    year: d.getFullYear(),
  };
}

export default function MeetingsList({ onSelectMeeting }: MeetingsListProps) {
  const { data: meetings = [], isLoading } = useGetMeetings();
  const createMeeting = useCreateMeeting();
  const deleteMeeting = useDeleteMeeting();
  const { clear } = useInternetIdentity();

  const [createOpen, setCreateOpen] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newTitle, setNewTitle] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate || !newTitle.trim()) {
      toast.error("Please fill in both date and title");
      return;
    }
    createMeeting.mutate(
      { date: newDate, title: newTitle.trim() },
      {
        onSuccess: (meeting) => {
          toast.success("Meeting created");
          setCreateOpen(false);
          setNewDate("");
          setNewTitle("");
          onSelectMeeting(meeting.id);
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.toLowerCase().includes("already") ||
            msg.toLowerCase().includes("duplicate")
          ) {
            toast.error("A meeting for this date already exists.");
          } else {
            toast.error("Failed to create meeting. Please try again.");
          }
        },
      },
    );
  };

  const handleDelete = (id: bigint) => {
    deleteMeeting.mutate(id, {
      onSuccess: () => toast.success("Meeting deleted"),
      onError: () => toast.error("Failed to delete meeting"),
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Header ── */}
      <header className="bg-card border-b border-border">
        {/* Thin accent line at top */}
        <div className="h-0.5 w-full bg-gradient-to-r from-section-treasures via-section-apply to-section-living" />
        <div className="max-w-2xl mx-auto px-5 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70 mb-1 font-display">
              JW Chairman Tool
            </p>
            <h1 className="text-2xl sm:text-[1.75rem] font-bold text-foreground tracking-tight leading-none font-display">
              Midweek Meetings
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              size="sm"
              className="shrink-0 gap-1.5"
            >
              <Plus className="h-4 w-4" />
              New Meeting
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clear}
              className="shrink-0 gap-1.5 text-muted-foreground hover:text-foreground"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ── Meeting list ── */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-6">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[76px] w-full rounded-xl" />
            ))}
          </div>
        ) : meetings.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="text-center py-20 space-y-4"
          >
            <div className="flex justify-center mb-3">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
                <BookOpen className="h-8 w-8 text-muted-foreground" />
              </div>
            </div>
            <h2 className="text-xl font-semibold text-foreground font-display">
              No meetings yet
            </h2>
            <p className="text-muted-foreground text-sm max-w-xs mx-auto leading-relaxed">
              Create your first meeting to start building the chairman's outline
              with timers and notes.
            </p>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              size="lg"
              className="mt-4 gap-2"
            >
              <Plus className="h-4 w-4" />
              Create First Meeting
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs text-muted-foreground mb-4 uppercase tracking-widest font-semibold font-display">
              {meetings.length} meeting{meetings.length !== 1 ? "s" : ""}
            </p>
            {meetings.map((meeting, i) => (
              <motion.div
                key={meeting.id.toString()}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: i * 0.04 }}
              >
                <MeetingCard
                  meeting={meeting}
                  onSelect={() => onSelectMeeting(meeting.id)}
                  onDelete={() => handleDelete(meeting.id)}
                  isDeleting={
                    deleteMeeting.isPending &&
                    deleteMeeting.variables === meeting.id
                  }
                />
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-card mt-auto">
        <div className="max-w-2xl mx-auto px-4 py-4 text-center">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
            © {new Date().getFullYear()}. Built with{" "}
            <Heart className="h-3 w-3 text-destructive fill-destructive" />{" "}
            using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground transition-colors"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>

      {/* ── Create meeting dialog ── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">New Meeting Week</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 pt-1">
            <div className="space-y-2">
              <Label htmlFor="meeting-date">Meeting Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="meeting-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => {
                    setNewDate(e.target.value);
                    if (e.target.value) {
                      const d = new Date(`${e.target.value}T12:00:00`);
                      const formatted = d.toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      });
                      setNewTitle(`Week of ${formatted}`);
                    }
                  }}
                  className="pl-9"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="meeting-title">Title</Label>
              <Input
                id="meeting-title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Week of March 1, 2026"
                required
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCreateOpen(false);
                  setNewDate("");
                  setNewTitle("");
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createMeeting.isPending}>
                {createMeeting.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                    Creating…
                  </>
                ) : (
                  "Create"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Meeting card ──────────────────────────────────────────────────────────────

interface MeetingCardProps {
  meeting: Meeting;
  onSelect: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

function MeetingCard({
  meeting,
  onSelect,
  onDelete,
  isDeleting,
}: MeetingCardProps) {
  const { month, day, year } = formatDateShort(meeting.date);

  return (
    <div className="group relative flex items-center gap-0 bg-card border border-border rounded-xl hover:border-ring/50 hover:shadow-card transition-all duration-150">
      {/* Clickable main area */}
      <button
        type="button"
        onClick={onSelect}
        className="flex-1 flex items-center gap-4 px-4 py-3.5 text-left min-w-0"
        disabled={isDeleting}
      >
        {/* Date badge */}
        <div className="shrink-0 text-center w-11 bg-muted/60 rounded-lg py-1.5 px-1">
          <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground leading-none font-display">
            {month}
          </div>
          <div className="text-xl font-bold text-foreground leading-tight tabular-nums font-display">
            {day}
          </div>
          <div className="text-[9px] text-muted-foreground leading-none tabular-nums">
            {year}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[15px] text-foreground truncate leading-snug font-display">
            {meeting.title}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {formatDate(meeting.date)}
          </p>
        </div>

        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0 mr-1" />
      </button>

      {/* Delete button */}
      <div className="shrink-0 pr-3">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-muted-foreground/40 hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100"
              disabled={isDeleting}
              aria-label="Delete meeting"
            >
              {isDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this meeting?</AlertDialogTitle>
              <AlertDialogDescription>
                "{meeting.title}" and all its parts, notes, and feedback will be
                permanently deleted.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
