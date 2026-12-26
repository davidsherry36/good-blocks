export type TickTickLink = {
  taskId: string;
  projectId: string;
  title: string;
};

export type TickTickTask = {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  dueDate: string | null;
};

export type TickTickStatus = {
  connected: boolean;
  source: "oauth" | "token" | "env" | "mock" | null;
  oauthAvailable: boolean;
  envTokenAvailable: boolean;
};
