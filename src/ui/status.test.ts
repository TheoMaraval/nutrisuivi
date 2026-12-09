import { describe, expect, it } from 'vitest';
import type { DayStatus } from '../domain/dayStatus';
import { STATUS_STYLE } from './status';

const STATUSES: DayStatus[] = ['empty', 'on_target', 'close', 'off_target'];

describe('STATUS_STYLE', () => {
  it('couvre chaque statut', () => {
    expect(Object.keys(STATUS_STYLE).sort()).toEqual([...STATUSES].sort());
  });
  it.each(STATUSES)('donne au statut %s un libellé et des classes', (status) => {
    const style = STATUS_STYLE[status];
    expect(style.label.trim()).not.toBe('');
    expect(style.badge).not.toBe('');
    expect(style.dot).not.toBe('');
    expect(style.marker).not.toBe('');
  });
  it('donne une forme différente à chaque statut (la couleur n’est jamais seule)', () => {
    const markers = STATUSES.map((status) => STATUS_STYLE[status].marker);
    expect(new Set(markers).size).toBe(STATUSES.length);
    expect(STATUS_STYLE.close.marker).toContain('border-2');
  });
});
