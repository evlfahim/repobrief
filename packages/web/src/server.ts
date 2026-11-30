import { createCore } from '@repobrief/core';

export function appInfo() {
  return { name: 'repobrief-web', core: createCore() };
}

console.log('RepoBrief web placeholder:', JSON.stringify(appInfo()));
