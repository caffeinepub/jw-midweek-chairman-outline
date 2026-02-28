// ── Timer ──────────────────────────────────────────────────────────────────────

export type TimerState = "idle" | "running" | "paused";

export interface TimerData {
  state: TimerState;
  remainingSeconds: number;
}

export type TimerMap = Record<string, TimerData>;

// ── Section config ─────────────────────────────────────────────────────────────

export interface SectionInfo {
  badgeClass: string;
  accentClass: string;
  label: string;
  shortLabel: string;
}

export const SECTION_CONFIG: Record<string, SectionInfo> = {
  "Treasures from God's Word": {
    badgeClass: "section-badge-treasures",
    accentClass: "section-accent-treasures",
    label: "TREASURES FROM GOD'S WORD",
    shortLabel: "Treasures",
  },
  "Apply Yourself to the Field Ministry": {
    badgeClass: "section-badge-apply",
    accentClass: "section-accent-apply",
    label: "APPLY YOURSELF TO THE FIELD MINISTRY",
    shortLabel: "Apply Yourself",
  },
  "Living as Christians": {
    badgeClass: "section-badge-living",
    accentClass: "section-accent-living",
    label: "LIVING AS CHRISTIANS",
    shortLabel: "Living as Christians",
  },
};

export function getSectionInfo(sectionName: string): SectionInfo {
  return (
    SECTION_CONFIG[sectionName] ?? {
      badgeClass: "section-badge-other",
      accentClass: "section-accent-other",
      label: sectionName.toUpperCase(),
      shortLabel: sectionName,
    }
  );
}

// ── Standard meeting parts ─────────────────────────────────────────────────────

export interface StandardPart {
  section: string;
  partTitle: string;
  durationMinutes: number;
  sortOrder: number;
}

export const STANDARD_MEETING_PARTS: StandardPart[] = [
  {
    section: "Treasures from God's Word",
    partTitle: "Opening Song & Prayer",
    durationMinutes: 5,
    sortOrder: 1,
  },
  {
    section: "Treasures from God's Word",
    partTitle: "Treasures Talk",
    durationMinutes: 10,
    sortOrder: 2,
  },
  {
    section: "Treasures from God's Word",
    partTitle: "Spiritual Gems",
    durationMinutes: 8,
    sortOrder: 3,
  },
  {
    section: "Treasures from God's Word",
    partTitle: "Bible Reading",
    durationMinutes: 4,
    sortOrder: 4,
  },
  {
    section: "Apply Yourself to the Field Ministry",
    partTitle: "Apply Yourself Part 1",
    durationMinutes: 4,
    sortOrder: 5,
  },
  {
    section: "Apply Yourself to the Field Ministry",
    partTitle: "Apply Yourself Part 2",
    durationMinutes: 4,
    sortOrder: 6,
  },
  {
    section: "Apply Yourself to the Field Ministry",
    partTitle: "Apply Yourself Part 3",
    durationMinutes: 4,
    sortOrder: 7,
  },
  {
    section: "Living as Christians",
    partTitle: "Living as Christians Talk 1",
    durationMinutes: 15,
    sortOrder: 8,
  },
  {
    section: "Living as Christians",
    partTitle: "Congregation Bible Study",
    durationMinutes: 30,
    sortOrder: 9,
  },
  {
    section: "Living as Christians",
    partTitle: "Review / Preview / CBS Conductor Comments",
    durationMinutes: 3,
    sortOrder: 10,
  },
  {
    section: "Living as Christians",
    partTitle: "Closing Song & Prayer",
    durationMinutes: 5,
    sortOrder: 11,
  },
];
