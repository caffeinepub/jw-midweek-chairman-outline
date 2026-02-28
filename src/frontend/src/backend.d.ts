import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Part {
    id: PartId;
    sortOrder: bigint;
    publisher: string;
    section: string;
    feedback: string;
    partTitle: string;
    durationMinutes: bigint;
    notes: string;
    meetingId: MeetingId;
}
export type PartId = bigint;
export interface PartInput {
    sortOrder: bigint;
    publisher: string;
    section: string;
    partTitle: string;
    durationMinutes: bigint;
}
export type MeetingId = bigint;
export interface Meeting {
    id: MeetingId;
    title: string;
    date: string;
    createdAt: bigint;
}
export interface UserProfile {
    name: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addPart(meetingId: MeetingId, section: string, partTitle: string, durationMinutes: bigint, publisher: string, sortOrder: bigint): Promise<Part>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    bulkAddParts(meetingId: MeetingId, partsInput: Array<PartInput>): Promise<Array<Part>>;
    createMeeting(date: string, title: string): Promise<Meeting>;
    deleteMeeting(id: MeetingId): Promise<void>;
    deletePart(id: PartId): Promise<void>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getMeeting(id: MeetingId): Promise<Meeting | null>;
    getMeetings(): Promise<Array<Meeting>>;
    getPartsForMeeting(meetingId: MeetingId): Promise<Array<Part>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updatePart(id: PartId, section: string, partTitle: string, durationMinutes: bigint, publisher: string, notes: string, feedback: string, sortOrder: bigint): Promise<Part | null>;
}
