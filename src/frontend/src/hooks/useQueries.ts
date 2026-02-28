import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Meeting, Part, PartInput } from "../backend.d";
import { useActor } from "./useActor";

// ── Meetings ──────────────────────────────────────────────────────────────────

export function useGetMeetings() {
  const { actor, isFetching } = useActor();
  return useQuery<Meeting[]>({
    queryKey: ["meetings"],
    queryFn: async () => {
      if (!actor) return [];
      const meetings = await actor.getMeetings();
      // Sort by date descending
      return [...meetings].sort((a, b) => b.date.localeCompare(a.date));
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetMeeting(id: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<Meeting | null>({
    queryKey: ["meeting", id?.toString()],
    queryFn: async () => {
      if (!actor || id === null) return null;
      return actor.getMeeting(id);
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useCreateMeeting() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ date, title }: { date: string; title: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.createMeeting(date, title);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
    },
  });
}

export function useDeleteMeeting() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteMeeting(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
    },
  });
}

// ── Parts ─────────────────────────────────────────────────────────────────────

export function useGetPartsForMeeting(meetingId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<Part[]>({
    queryKey: ["parts", meetingId?.toString()],
    queryFn: async () => {
      if (!actor || meetingId === null) return [];
      const parts = await actor.getPartsForMeeting(meetingId);
      return [...parts].sort(
        (a, b) => Number(a.sortOrder) - Number(b.sortOrder),
      );
    },
    enabled: !!actor && !isFetching && meetingId !== null,
  });
}

export function useAddPart() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      meetingId,
      section,
      partTitle,
      durationMinutes,
      publisher,
      sortOrder,
    }: {
      meetingId: bigint;
      section: string;
      partTitle: string;
      durationMinutes: bigint;
      publisher: string;
      sortOrder: bigint;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.addPart(
        meetingId,
        section,
        partTitle,
        durationMinutes,
        publisher,
        sortOrder,
      );
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["parts", vars.meetingId.toString()],
      });
    },
  });
}

export function useBulkAddParts() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      meetingId,
      partsInput,
    }: {
      meetingId: bigint;
      partsInput: PartInput[];
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.bulkAddParts(meetingId, partsInput);
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["parts", vars.meetingId.toString()],
      });
    },
  });
}

export function useUpdatePart() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      meetingId: _meetingId,
      section,
      partTitle,
      durationMinutes,
      publisher,
      notes,
      feedback,
      sortOrder,
    }: {
      id: bigint;
      meetingId: bigint;
      section: string;
      partTitle: string;
      durationMinutes: bigint;
      publisher: string;
      notes: string;
      feedback: string;
      sortOrder: bigint;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.updatePart(
        id,
        section,
        partTitle,
        durationMinutes,
        publisher,
        notes,
        feedback,
        sortOrder,
      );
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["parts", vars.meetingId.toString()],
      });
    },
  });
}

export function useDeletePart() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      meetingId: _meetingId2,
    }: { id: bigint; meetingId: bigint }) => {
      if (!actor) throw new Error("No actor");
      return actor.deletePart(id);
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["parts", vars.meetingId.toString()],
      });
    },
  });
}
