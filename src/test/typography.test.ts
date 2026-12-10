import { describe, expect, it } from 'vitest';

const SOURCES = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Espaces normales interdites dans le code (les commentaires et les lignes `typo-ok` sont ignorés). */
const RULES: readonly { name: string; pattern: RegExp }[] = [
  { name: 'espace normale avant %', pattern: /[\d}] %/ },
  { name: 'espace normale avant une unité', pattern: /[\d}] (?:g|kcal|j|ml)(?![\p{L}\d_-])/u },
  { name: 'espace normale après «', pattern: /« / },
  { name: 'espace normale avant »', pattern: / »/ },
];

function isComment(line: string): boolean {
  const text = line.trim();
  return ['//', '*', '/*', '{/*'].some((start) => text.startsWith(start));
}

describe('typographie', () => {
  it('espaces insécables avant les unités et dans les guillemets', () => {
    const problems = Object.entries(SOURCES).flatMap(([file, text]) =>
      text
        .split('\n')
        .flatMap((line, index) =>
          isComment(line) || line.includes('typo-ok')
            ? []
            : RULES.filter(({ pattern }) => pattern.test(line)).map(
                ({ name }) => `${file}:${index + 1} ${name}`,
              ),
        ),
    );
    expect(problems).toEqual([]);
  });
});
