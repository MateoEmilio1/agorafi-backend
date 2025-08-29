export const logger = {
  info: (message: string, data?: unknown): void => {
    console.log(`\x1b[36m[INFO]\x1b[0m ${message}`, data || "");
  },

  warn: (message: string, data?: unknown): void => {
    console.log(`\x1b[33m[WARN]\x1b[0m ${message}`, data || "");
  },

  error: (message: string, error?: unknown): void => {
    console.error(`\x1b[31m[ERROR]\x1b[0m ${message}`, error || "");
  },
};
