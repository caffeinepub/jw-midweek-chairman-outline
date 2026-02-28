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
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  FileUp,
  Loader2,
  LogOut,
  Plus,
  Trash2,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Part, PartInput } from "../backend.d";
import AddPartDialog from "../components/AddPartDialog";
import ImportScheduleDialog from "../components/ImportScheduleDialog";
import MeetingPartCard from "../components/MeetingPartCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useBulkAddParts,
  useDeleteMeeting,
  useDeletePart,
  useGetMeeting,
  useGetPartsForMeeting,
  useUpdatePart,
} from "../hooks/useQueries";
import type { TimerMap } from "../types/meeting";
import { STANDARD_MEETING_PARTS, getSectionInfo } from "../types/meeting";

interface MeetingDetailProps {
  meetingId: bigint;
  onBack: () => void;
}

export default function MeetingDetail({
  meetingId,
  onBack,
}: MeetingDetailProps) {
  const { data: meeting, isLoading: meetingLoading } = useGetMeeting(meetingId);
  const { data: parts = [], isLoading: partsLoading } =
    useGetPartsForMeeting(meetingId);

  const updatePart = useUpdatePart();
  const deletePart = useDeletePart();
  const deleteMeeting = useDeleteMeeting();
  const bulkAddParts = useBulkAddParts();
  const { clear } = useInternetIdentity();

  // Local state
  const [localParts, setLocalParts] = useState<Part[]>([]);
  const [timers, setTimers] = useState<TimerMap>({});
  const intervalsRef = useRef<Record<string, ReturnType<typeof setInterval>>>(
    {},
  );

  const [addPartOpen, setAddPartOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [setupLoading, setSetupLoading] = useState(false);

  // Sync local parts from server
  useEffect(() => {
    setLocalParts(parts);
  }, [parts]);

  // Initialize timers when parts load
  useEffect(() => {
    if (parts.length > 0) {
      setTimers((prev) => {
        const next = { ...prev };
        for (const part of parts) {
          const key = part.id.toString();
          if (!next[key]) {
            next[key] = {
              state: "idle",
              remainingSeconds: Number(part.durationMinutes) * 60,
            };
          }
        }
        return next;
      });
    }
  }, [parts]);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      for (const id of Object.values(intervalsRef.current)) clearInterval(id);
    };
  }, []);

  const getTimer = useCallback(
    (partKey: string, durationMinutes: number) =>
      timers[partKey] ?? {
        state: "idle" as const,
        remainingSeconds: durationMinutes * 60,
      },
    [timers],
  );

  // ── Timer controls ───────────────────────────────────────────────────────────

  const handleTimerStart = useCallback((partKey: string) => {
    // Pause all other running timers
    setTimers((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (key !== partKey && next[key].state === "running") {
          clearInterval(intervalsRef.current[key]);
          delete intervalsRef.current[key];
          next[key] = { ...next[key], state: "paused" };
        }
      }
      if (next[partKey]) {
        next[partKey] = { ...next[partKey], state: "running" };
      }
      return next;
    });

    if (intervalsRef.current[partKey])
      clearInterval(intervalsRef.current[partKey]);
    intervalsRef.current[partKey] = setInterval(() => {
      setTimers((prev) => {
        const timer = prev[partKey];
        if (!timer || timer.state !== "running") {
          clearInterval(intervalsRef.current[partKey]);
          delete intervalsRef.current[partKey];
          return prev;
        }
        return {
          ...prev,
          [partKey]: { ...timer, remainingSeconds: timer.remainingSeconds - 1 },
        };
      });
    }, 1000);
  }, []);

  const handleTimerPause = useCallback((partKey: string) => {
    clearInterval(intervalsRef.current[partKey]);
    delete intervalsRef.current[partKey];
    setTimers((prev) => {
      if (!prev[partKey]) return prev;
      return { ...prev, [partKey]: { ...prev[partKey], state: "paused" } };
    });
  }, []);

  const handleTimerReset = useCallback(
    (partKey: string) => {
      clearInterval(intervalsRef.current[partKey]);
      delete intervalsRef.current[partKey];
      setTimers((prev) => {
        const part = localParts.find((p) => p.id.toString() === partKey);
        const durationSeconds = part ? Number(part.durationMinutes) * 60 : 0;
        return {
          ...prev,
          [partKey]: { state: "idle", remainingSeconds: durationSeconds },
        };
      });
    },
    [localParts],
  );

  // ── Part field handlers ──────────────────────────────────────────────────────

  const handlePublisherChange = useCallback((id: bigint, value: string) => {
    setLocalParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, publisher: value } : p)),
    );
  }, []);

  const handlePublisherBlur = useCallback(
    (part: Part) => {
      updatePart.mutate(
        {
          id: part.id,
          meetingId,
          section: part.section,
          partTitle: part.partTitle,
          durationMinutes: part.durationMinutes,
          publisher: part.publisher,
          notes: part.notes,
          feedback: part.feedback,
          sortOrder: part.sortOrder,
        },
        { onError: () => toast.error("Failed to save publisher") },
      );
    },
    [meetingId, updatePart],
  );

  const handleNotesChange = useCallback((id: bigint, value: string) => {
    setLocalParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, notes: value } : p)),
    );
  }, []);

  const handleNotesBlur = useCallback(
    (part: Part) => {
      updatePart.mutate(
        {
          id: part.id,
          meetingId,
          section: part.section,
          partTitle: part.partTitle,
          durationMinutes: part.durationMinutes,
          publisher: part.publisher,
          notes: part.notes,
          feedback: part.feedback,
          sortOrder: part.sortOrder,
        },
        { onError: () => toast.error("Failed to save notes") },
      );
    },
    [meetingId, updatePart],
  );

  const handleFeedbackChange = useCallback((id: bigint, value: string) => {
    setLocalParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, feedback: value } : p)),
    );
  }, []);

  const handleFeedbackBlur = useCallback(
    (part: Part) => {
      updatePart.mutate(
        {
          id: part.id,
          meetingId,
          section: part.section,
          partTitle: part.partTitle,
          durationMinutes: part.durationMinutes,
          publisher: part.publisher,
          notes: part.notes,
          feedback: part.feedback,
          sortOrder: part.sortOrder,
        },
        { onError: () => toast.error("Failed to save feedback") },
      );
    },
    [meetingId, updatePart],
  );

  const handleDeletePart = useCallback(
    (partId: bigint) => {
      deletePart.mutate(
        { id: partId, meetingId },
        {
          onSuccess: () => toast.success("Part removed"),
          onError: () => toast.error("Failed to remove part"),
        },
      );
    },
    [meetingId, deletePart],
  );

  const handleDeleteMeeting = useCallback(() => {
    deleteMeeting.mutate(meetingId, {
      onSuccess: () => {
        toast.success("Meeting deleted");
        onBack();
      },
      onError: () => toast.error("Failed to delete meeting"),
    });
  }, [meetingId, deleteMeeting, onBack]);

  const doQuickSetup = useCallback(async () => {
    setSetupLoading(true);
    try {
      const partsInput: PartInput[] = STANDARD_MEETING_PARTS.map((p) => ({
        section: p.section,
        partTitle: p.partTitle,
        durationMinutes: BigInt(p.durationMinutes),
        publisher: "",
        sortOrder: BigInt(p.sortOrder),
      }));
      await bulkAddParts.mutateAsync({ meetingId, partsInput });
      toast.success("Standard meeting structure added!");
    } catch {
      toast.error("Failed to set up standard structure");
    } finally {
      setSetupLoading(false);
    }
  }, [meetingId, bulkAddParts]);

  // Group parts by section
  const sectionGroups = localParts.reduce<
    { sectionName: string; parts: Part[] }[]
  >((acc, part) => {
    const last = acc[acc.length - 1];
    if (last && last.sectionName === part.section) {
      last.parts.push(part);
    } else {
      acc.push({ sectionName: part.section, parts: [part] });
    }
    return acc;
  }, []);

  const totalMinutes = localParts.reduce(
    (sum, p) => sum + Number(p.durationMinutes),
    0,
  );
  const hasActivePart = Object.values(timers).some(
    (t) => t.state === "running",
  );

  if (meetingLoading || partsLoading) {
    return (
      <div className="min-h-screen bg-background p-4 space-y-3 max-w-4xl mx-auto">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Sticky header ── */}
      <header className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border">
        {/* Section-colour accent stripe */}
        <div className="h-0.5 w-full bg-gradient-to-r from-section-treasures via-section-apply to-section-living" />
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="shrink-0"
            aria-label="Back to meetings list"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-base truncate leading-tight text-foreground font-display">
              {meeting?.title ?? "Meeting Outline"}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
              {meeting?.date
                ? new Date(`${meeting.date}T12:00:00`).toLocaleDateString(
                    "en-US",
                    {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    },
                  )
                : ""}
              {totalMinutes > 0 && (
                <>
                  <span className="text-border">·</span>
                  <span>{totalMinutes} min total</span>
                </>
              )}
              {hasActivePart && (
                <>
                  <span className="text-border">·</span>
                  <span className="text-timer-running flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-timer-running inline-block animate-pulse" />
                    Timer running
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setImportOpen(true)}
              className="h-8 text-xs gap-1.5 hidden sm:flex"
            >
              <FileUp className="h-3.5 w-3.5" />
              Import
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddPartOpen(true)}
              className="h-8 text-xs gap-1.5 hidden sm:flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Part
            </Button>

            {/* Quick Setup — only show if no parts or with confirm if parts exist */}
            {localParts.length === 0 ? (
              <Button
                type="button"
                size="sm"
                onClick={doQuickSetup}
                disabled={setupLoading}
                className="h-8 text-xs gap-1.5"
              >
                {setupLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="h-3.5 w-3.5" />
                )}
                Quick Setup
              </Button>
            ) : (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={setupLoading}
                    className="h-8 text-xs gap-1.5 hidden sm:flex"
                  >
                    {setupLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Zap className="h-3.5 w-3.5" />
                    )}
                    Quick Setup
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Replace existing parts?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Quick Setup will add the 11 standard meeting parts. Your
                      existing parts will remain — they won't be deleted, but
                      the standard parts will be appended.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={doQuickSetup}>
                      Add Standard Parts
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}

            {/* Delete meeting */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  aria-label="Delete this meeting"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this meeting?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete "{meeting?.title}" and all its
                    parts, notes, and feedback.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteMeeting}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Sign out */}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={clear}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Mobile action row */}
        <div className="sm:hidden flex items-center gap-2 px-4 pb-3 overflow-x-auto">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setImportOpen(true)}
            className="h-7 text-xs gap-1.5 shrink-0"
          >
            <FileUp className="h-3 w-3" />
            Import
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setAddPartOpen(true)}
            className="h-7 text-xs gap-1.5 shrink-0"
          >
            <Plus className="h-3 w-3" />
            Add Part
          </Button>
          {localParts.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={setupLoading}
                  className="h-7 text-xs gap-1.5 shrink-0"
                >
                  <Zap className="h-3 w-3" />
                  Quick Setup
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Add standard parts?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The 11 standard meeting parts will be appended to the
                    existing parts.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={doQuickSetup}>
                    Add Standard Parts
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          {localParts.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="text-center py-16 space-y-4"
            >
              <div className="flex justify-center mb-3">
                <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                  <Zap className="h-7 w-7 text-muted-foreground" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-foreground font-display">
                No parts yet
              </h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                Use Quick Setup to load the standard 11-part JW midweek meeting
                structure, import your weekly schedule, or add parts manually.
              </p>
              <div className="flex flex-wrap gap-3 justify-center pt-2">
                <Button
                  type="button"
                  onClick={doQuickSetup}
                  disabled={setupLoading}
                  className="gap-2"
                >
                  {setupLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Zap className="h-4 w-4" />
                  )}
                  {setupLoading ? "Setting up…" : "Quick Setup"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setImportOpen(true)}
                  className="gap-2"
                >
                  <FileUp className="h-4 w-4" />
                  Import Schedule
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddPartOpen(true)}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Part Manually
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="parts"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Parts count */}
              <p className="text-xs text-muted-foreground uppercase tracking-widest font-semibold font-display">
                {localParts.length} part{localParts.length !== 1 ? "s" : ""}
              </p>

              {/* Section groups */}
              {sectionGroups.map(({ sectionName, parts: sectionParts }) => {
                const info = getSectionInfo(sectionName);
                return (
                  <section key={sectionName} aria-label={sectionName}>
                    {/* Section header */}
                    <div className="flex items-center gap-3 mb-3">
                      <span
                        className={`px-3 py-1 text-[11px] font-bold uppercase tracking-widest rounded-full ${info.badgeClass}`}
                      >
                        {info.shortLabel}
                      </span>
                      <div className="flex-1 h-px bg-border/50" />
                    </div>

                    {/* Parts in section */}
                    <div className="space-y-3">
                      {sectionParts.map((part) => {
                        const partKey = part.id.toString();
                        const timer = getTimer(
                          partKey,
                          Number(part.durationMinutes),
                        );
                        const isActive = timer.state === "running";

                        return (
                          <div key={partKey} className="relative group">
                            <MeetingPartCard
                              part={part}
                              isActive={isActive}
                              timer={timer}
                              onTimerStart={handleTimerStart}
                              onTimerPause={handleTimerPause}
                              onTimerReset={handleTimerReset}
                              onPublisherChange={handlePublisherChange}
                              onPublisherBlur={handlePublisherBlur}
                              onNotesChange={handleNotesChange}
                              onNotesBlur={handleNotesBlur}
                              onFeedbackChange={handleFeedbackChange}
                              onFeedbackBlur={handleFeedbackBlur}
                            />

                            {/* Delete part button */}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                  aria-label={`Remove ${part.partTitle}`}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Remove this part?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    "{part.partTitle}" will be removed from the
                                    meeting outline.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeletePart(part.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Remove
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ── Dialogs ── */}
      <AddPartDialog
        open={addPartOpen}
        onOpenChange={setAddPartOpen}
        meetingId={meetingId}
        existingPartsCount={localParts.length}
      />

      <ImportScheduleDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        meetingId={meetingId}
        existingPartsCount={localParts.length}
      />
    </div>
  );
}
