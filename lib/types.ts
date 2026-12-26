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
  slug: string | null;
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
  steps: number | null;
  ticktickTaskId: string | null;
  ticktickProjectId: string | null;
  ticktickTitle: string | null;
  ticktickCompleted: boolean;
  oneOffName: string | null;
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
  ticktickTaskId: string | null;
  ticktickProjectId: string | null;
  ticktickTitle: string | null;
  megaStoneId: string | null;
  megaTitle: string | null;
};

export type AppState = {
  viewer: { name: string; initial: string; email: string; isOwner: boolean };
  settings: { autoTrackWalkSteps: boolean; hasApiToken: boolean };
  activities: Activity[];
  pins: string[];
  blocks: Block[];
  timer: Timer | null;
  hasDemo: boolean;
  weekStart: string;
  weekReflection: string;
  intentions: { activityId: string; position: number }[];
  intentionDay: string;
  aliases: PhraseAlias[];
};

export type AuthStatus = {
  needsSetup: boolean;
  authenticated: boolean;
  user: { name: string; email: string; isOwner: boolean } | null;
};

export type PhraseAlias = {
  phrase: string;
  activityId: string;
};

export type TargetMinutes = number | null;
