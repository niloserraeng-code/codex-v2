declare const __APP_MODE__: string;

export type AppMode = "demo" | "test" | "production";

const configuredMode = __APP_MODE__ as AppMode;

export const appMode: AppMode = ["demo", "test", "production"].includes(configuredMode)
  ? configuredMode
  : "demo";

export const isDemoMode = () => appMode === "demo";
