import Map "mo:core/Map";
import Array "mo:core/Array";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";
import Migration "migration";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

(with migration = Migration.run)
actor {
  // Initialize the access control system
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type MeetingId = Nat;
  type PartId = Nat;

  public type Meeting = {
    id : MeetingId;
    date : Text;
    title : Text;
    createdAt : Int;
  };

  public type Part = {
    id : PartId;
    meetingId : MeetingId;
    section : Text;
    partTitle : Text;
    durationMinutes : Nat;
    publisher : Text;
    notes : Text;
    feedback : Text;
    sortOrder : Nat;
  };

  public type PartInput = {
    section : Text;
    partTitle : Text;
    durationMinutes : Nat;
    publisher : Text;
    sortOrder : Nat;
  };

  public type UserProfile = {
    name : Text;
  };

  module Meeting {
    public func compare(meeting1 : Meeting, meeting2 : Meeting) : Order.Order {
      Text.compare(meeting2.date, meeting1.date);
    };
  };

  module Part {
    public func compare(part1 : Part, part2 : Part) : Order.Order {
      Nat.compare(part1.sortOrder, part2.sortOrder);
    };
  };

  let meetings = Map.empty<Principal, Map.Map<MeetingId, Meeting>>();
  let parts = Map.empty<Principal, Map.Map<PartId, Part>>();

  let nextMeetingId = Map.empty<Principal, Nat>();
  let nextPartId = Map.empty<Principal, Nat>();

  let userProfiles = Map.empty<Principal, UserProfile>();

  func getNextMeetingId(userId : Principal) : Nat {
    switch (nextMeetingId.get(userId)) {
      case (null) {
        nextMeetingId.add(userId, 1);
        0;
      };
      case (?id) {
        let nextId = id + 1;
        nextMeetingId.add(userId, nextId);
        id;
      };
    };
  };

  func getNextPartId(userId : Principal) : Nat {
    switch (nextPartId.get(userId)) {
      case (null) {
        nextPartId.add(userId, 1);
        0;
      };
      case (?id) {
        let nextId = id + 1;
        nextPartId.add(userId, nextId);
        id;
      };
    };
  };

  // User Profile Functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Meeting and Part Management Functions
  public shared ({ caller }) func createMeeting(
    date : Text,
    title : Text,
  ) : async Meeting {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create meetings");
    };

    let userId = caller;
    let id = getNextMeetingId(userId);

    let meeting : Meeting = {
      id;
      date;
      title;
      createdAt = Time.now();
    };

    let userMeetings = switch (meetings.get(userId)) {
      case (null) { Map.empty<MeetingId, Meeting>() };
      case (?m) { m };
    };

    userMeetings.add(id, meeting);
    meetings.add(userId, userMeetings);

    meeting;
  };

  public query ({ caller }) func getMeetings() : async [Meeting] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view meetings");
    };

    let userId = caller;
    let userMeetings = switch (meetings.get(userId)) {
      case (null) { Map.empty<MeetingId, Meeting>() };
      case (?m) { m };
    };
    userMeetings.values().toArray().sort();
  };

  public query ({ caller }) func getMeeting(id : MeetingId) : async ?Meeting {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view meetings");
    };

    let userId = caller;
    switch (meetings.get(userId)) {
      case (null) { null };
      case (?userMeetings) { userMeetings.get(id) };
    };
  };

  public shared ({ caller }) func deleteMeeting(id : MeetingId) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete meetings");
    };

    let userId = caller;
    let userMeetings = switch (meetings.get(userId)) {
      case (null) { Map.empty<MeetingId, Meeting>() };
      case (?m) { m };
    };

    if (not userMeetings.containsKey(id)) {
      Runtime.trap("Meeting not found");
    };

    let filteredMeetings = Map.fromIter<MeetingId, Meeting>(
      userMeetings.entries().filter(
        func((meetingId, _)) { meetingId != id }
      )
    );
    meetings.add(userId, filteredMeetings);

    let userParts = switch (parts.get(userId)) {
      case (null) { Map.empty<PartId, Part>() };
      case (?p) { p };
    };

    let filteredParts = Map.fromIter<PartId, Part>(
      userParts.entries().filter(
        func((_, part)) { part.meetingId != id }
      )
    );
    parts.add(userId, filteredParts);
  };

  public shared ({ caller }) func addPart(
    meetingId : MeetingId,
    section : Text,
    partTitle : Text,
    durationMinutes : Nat,
    publisher : Text,
    sortOrder : Nat,
  ) : async Part {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add parts");
    };

    let userId = caller;

    let userMeetings = switch (meetings.get(userId)) {
      case (null) { Map.empty<MeetingId, Meeting>() };
      case (?m) { m };
    };

    switch (userMeetings.get(meetingId)) {
      case (null) { Runtime.trap("Meeting not found") };
      case (?_) {
        let id = getNextPartId(userId);

        let part : Part = {
          id;
          meetingId;
          section;
          partTitle;
          durationMinutes;
          publisher;
          notes = "";
          feedback = "";
          sortOrder;
        };

        let userParts = switch (parts.get(userId)) {
          case (null) { Map.empty<PartId, Part>() };
          case (?p) { p };
        };

        userParts.add(id, part);
        parts.add(userId, userParts);

        part;
      };
    };
  };

  public shared ({ caller }) func updatePart(
    id : PartId,
    section : Text,
    partTitle : Text,
    durationMinutes : Nat,
    publisher : Text,
    notes : Text,
    feedback : Text,
    sortOrder : Nat,
  ) : async ?Part {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update parts");
    };

    let userId = caller;
    let userParts = switch (parts.get(userId)) {
      case (null) { Map.empty<PartId, Part>() };
      case (?p) { p };
    };

    switch (userParts.get(id)) {
      case (null) { null };
      case (?existingPart) {
        let updatedPart : Part = {
          id;
          meetingId = existingPart.meetingId;
          section;
          partTitle;
          durationMinutes;
          publisher;
          notes;
          feedback;
          sortOrder;
        };

        userParts.add(id, updatedPart);
        parts.add(userId, userParts);

        ?updatedPart;
      };
    };
  };

  public shared ({ caller }) func deletePart(id : PartId) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete parts");
    };

    let userId = caller;
    let userParts = switch (parts.get(userId)) {
      case (null) { Map.empty<PartId, Part>() };
      case (?p) { p };
    };

    if (not userParts.containsKey(id)) {
      Runtime.trap("Part not found");
    };

    let filteredParts = Map.fromIter<PartId, Part>(
      userParts.entries().filter(
        func((partId, _)) { partId != id }
      )
    );
    parts.add(userId, filteredParts);
  };

  public query ({ caller }) func getPartsForMeeting(meetingId : MeetingId) : async [Part] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view parts");
    };

    let userParts = switch (parts.get(caller)) {
      case (null) { Map.empty<PartId, Part>() };
      case (?p) { p };
    };

    userParts.values().toArray().filter(
      func(p) { p.meetingId == meetingId }
    ).sort();
  };

  public shared ({ caller }) func bulkAddParts(
    meetingId : MeetingId,
    partsInput : [PartInput],
  ) : async [Part] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add parts");
    };

    let userId = caller;
    let userMeetings = switch (meetings.get(userId)) {
      case (null) { Map.empty<MeetingId, Meeting>() };
      case (?m) { m };
    };

    switch (userMeetings.get(meetingId)) {
      case (null) { Runtime.trap("Meeting not found") };
      case (?_) {
        let newParts = partsInput.map(
          func(input) {
            let id = getNextPartId(userId);

            let part : Part = {
              id;
              meetingId;
              section = input.section;
              partTitle = input.partTitle;
              durationMinutes = input.durationMinutes;
              publisher = input.publisher;
              notes = "";
              feedback = "";
              sortOrder = input.sortOrder;
            };

            let userParts = switch (parts.get(userId)) {
              case (null) { Map.empty<PartId, Part>() };
              case (?p) { p };
            };

            userParts.add(id, part);
            parts.add(userId, userParts);

            part;
          }
        );
        newParts;
      };
    };
  };
};
