export type MegaKind = "creative" | "community";
export type MegaStatus = "idea" | "active" | "sealed";

export type MegaMilestone = {
  id: string;
  title: string;
  done: boolean;
};

export type MegaSession = {
  id: string;
  minutes: number;
  note: string;
  startedAt: string;
};

export type MegaStone = {
  id: string;
  title: string;
  kind: MegaKind;
  status: MegaStatus;
  horizon: string;
  targetDate: string | null;
  aim: string;
  stoneId: string;
  sessions: MegaSession[];
  milestones: MegaMilestone[];
  minutes: number;
  sealedAt: string | null;
};

export type MegaBoard = {
  active: MegaStone[];
  ideas: MegaStone[];
  sealed: MegaStone[];
};
