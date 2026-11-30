import { describe, it, expect } from 'vitest';
import { createCore, CORE_VERSION } from '@repobrief/core';

describe('workspace', () => {
  it('core package is importable', () => {
    expect(CORE_VERSION).toBe('0.1.0');
    expect(createCore().version).toBe(CORE_VERSION);
  });
});
