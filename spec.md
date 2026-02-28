# JW Midweek Chairman Outline

## Current State

The app has a Motoko backend with meetings and parts stored in shared global maps (`Map<MeetingId, Meeting>` and `Map<PartId, Part>`). There is no authentication or user isolation -- any authenticated or anonymous caller can read and modify all meetings and parts. The frontend has no login flow and no concept of the current user.

## Requested Changes (Diff)

### Add
- Authorization component (Internet Identity login) so users must sign in before using the app.
- Per-user data isolation: every meeting and part is keyed by the caller's Principal. A user can only read, create, update, or delete their own meetings and parts.
- Login/logout UI in the frontend (header area).
- Guard: if the user is not logged in, show a login screen instead of the meetings list.

### Modify
- Backend: replace shared global maps with per-principal maps (`Map<Principal, Map<MeetingId, Meeting>>` and `Map<Principal, Map<PartId, Part>>`). All read/write operations filter by `caller` principal.
- All backend functions (`createMeeting`, `getMeetings`, `getMeeting`, `deleteMeeting`, `addPart`, `updatePart`, `deletePart`, `getPartsForMeeting`, `bulkAddParts`) must enforce that the caller owns the resource before acting on it.
- Frontend `App.tsx`: wrap app in auth context; show login gate when unauthenticated; show logout button when authenticated.

### Remove
- Nothing removed functionally -- all existing features remain, just scoped per user.

## Implementation Plan

1. Select `authorization` Caffeine component.
2. Regenerate backend with per-principal data isolation on all CRUD operations.
3. Update frontend:
   - Wrap app in the auth provider from the authorization component.
   - Show a login/landing screen when not authenticated.
   - Show logout button in the header when authenticated.
   - Ensure all backend calls only happen when a user is logged in.
