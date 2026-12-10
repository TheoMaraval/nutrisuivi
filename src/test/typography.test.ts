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

/** `{' '}` en fin de ligne JSX puis une unité au début de la suivante : l'espace reste sécable. */
const SPLIT_UNIT = /\{' '\}\s*\n\s*(?:g|kcal|j|ml|%)(?![\p{L}\d_-])/gu;

function isComment(line: string): boolean {
  const text = line.trim();
  return ['//', '*', '/*', '{/*'].some((start) => text.startsWith(start));
}

/** Numéros des lignes qui finissent par `{' '}` alors que la suivante commence par une unité. */
function splitUnitLines(text: string): number[] {
  return [...text.matchAll(SPLIT_UNIT)].map(
    (match) => text.slice(0, match.index).split('\n').length,
  );
}

describe('typographie', () => {
  it('espaces insécables avant les unités et dans les guillemets', () => {
    const problems = Object.entries(SOURCES).flatMap(([file, text]) => [
      ...text
        .split('\n')
        .flatMap((line, index) =>
          isComment(line) || line.includes('typo-ok')
            ? []
            : RULES.filter(({ pattern }) => pattern.test(line)).map(
                ({ name }) => `${file}:${index + 1} ${name}`,
              ),
        ),
      ...splitUnitLines(text).map((line) => `${file}:${line} espace normale avant une unité`),
    ]);
    expect(problems).toEqual([]);
  });

  it('repère une unité renvoyée à la ligne après {" "}', () => {
    const chart = ['<p>', '  {average}', "  </span>{' '}", '  kcal', '</p>'].join('\n');
    expect(splitUnitLines(chart)).toEqual([3]);
    expect(splitUnitLines("  </span>{' '}\n  %\n")).toEqual([1]);
    expect(splitUnitLines('  Pas encore de compte ?{\' \'}\n  <Link to="/inscription">')).toEqual(
      [],
    );
    expect(splitUnitLines("  {count}{' '}\n  grammes\n")).toEqual([]);
  });
});
