export const CORE_VERSION = '0.1.0';

export interface RepoBriefCore {
  version: string;
}

export function createCore(): RepoBriefCore {
  return { version: CORE_VERSION };
}

export * from './ingest.js';
export * from './issues.js';
export * from './store.js';
export * from './summarize.js';
export * from './freshness.js';
export * from './export.js';
export * from './api.js';
