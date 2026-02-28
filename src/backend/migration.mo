import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";

module {
  type MeetingId = Nat;
  type PartId = Nat;
  type UserId = Principal.Principal;

  type Meeting = {
    id : MeetingId;
    date : Text;
    title : Text;
    createdAt : Int;
  };

  type Part = {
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

  type OldActor = {
    meetings : Map.Map<MeetingId, Meeting>;
    parts : Map.Map<PartId, Part>;
    nextMeetingId : Nat;
    nextPartId : Nat;
  };

  type NewActor = {
    meetings : Map.Map<UserId, Map.Map<MeetingId, Meeting>>;
    parts : Map.Map<UserId, Map.Map<PartId, Part>>;
    nextMeetingId : Map.Map<UserId, Nat>;
    nextPartId : Map.Map<UserId, Nat>;
  };

  public func run(_ : OldActor) : NewActor {
    let emptyMeetings = Map.empty<UserId, Map.Map<MeetingId, Meeting>>();
    let emptyParts = Map.empty<UserId, Map.Map<PartId, Part>>();
    let emptyMeetingIds = Map.empty<UserId, Nat>();
    let emptyPartIds = Map.empty<UserId, Nat>();

    {
      meetings = emptyMeetings;
      parts = emptyParts;
      nextMeetingId = emptyMeetingIds;
      nextPartId = emptyPartIds;
    };
  };
};
