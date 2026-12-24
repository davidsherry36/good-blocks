export type CategoryId = "body" | "people" | "craft" | "wealth";

export type Activity = {
  id: string;
  slug: string | null;
  name: string;
  shortName: string;
  category: CategoryId;
  icon: string;
  shape: string;
  color: string;
  custom: boolean;
  archived: boolean;
};

export type Block = {
  id: string;
  activityId: string;
  activityName: string;
  shortName: string;
  category: CategoryId;
  icon: string;
  shape: string;
  color: string;
  startedAt: string;
  endedAt: string;
  pauseMs: number;
  intention: string;
  targetMinutes: number | null;
  source: string;
};

export type Timer = {
  activityId: string;
  activityName: string;
  shortName: string;
  category: CategoryId;
  icon: string;
  shape: string;
  color: string;
  startedAt: string;
  accumulatedPauseMs: number;
  pausedAt: string | null;
  targetMinutes: number | null;
  intention: string;
};

export type AppState = {
  viewer: { name: string; initial: string };
  activities: Activity[];
  pins: string[];
  blocks: Block[];
  timer: Timer | null;
  hasDemo: boolean;
  weekStart: string;
  weekReflection: string;
};

export type TargetMinutes = number | null;
