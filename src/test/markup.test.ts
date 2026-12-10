import { describe, expect, it } from 'vitest';

const SOURCES = import.meta.glob<string>(['/src/**/*.tsx', '!/src/**/*.test.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('balisage', () => {
  it('chaque <ul> garde son rôle de liste (Safari et VoiceOver le perdent sans puces)', () => {
    const missing = Object.entries(SOURCES).flatMap(([file, text]) =>
      [...text.matchAll(/<ul\b(?![^>]*(?<![\w-])role=)/g)].map(() => file),
    );
    expect(missing).toEqual([]);
  });
});
