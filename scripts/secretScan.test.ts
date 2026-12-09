import { describe, expect, it } from 'vitest';
import { findSecretKinds } from './secretScan';

function jwt(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.c2lnbmF0dXJl`;
}

describe('findSecretKinds', () => {
  it('ignore le garde-fou du front (la chaîne seule, sans valeur)', () => {
    expect(findSecretKinds('if(e.startsWith("sb_secret_"))throw new Error("Clé")')).toEqual([]);
    expect(findSecretKinds("key.startsWith('sb_secret_')")).toEqual([]);
    expect(findSecretKinds('key.startsWith(`sb_secret_`)')).toEqual([]);
  });
  it('trouve une valeur de clé secrète au nouveau format', () => {
    expect(findSecretKinds('const k="sb_secret_AbCdEf12345678";')).toEqual(['clé sb_secret_']);
  });
  it('trouve un JWT service_role, pas un JWT anon', () => {
    expect(findSecretKinds(`a="${jwt({ role: 'anon' })}"`)).toEqual([]);
    expect(findSecretKinds(`a="${jwt({ role: 'service_role' })}"`)).toEqual(['JWT service_role']);
  });
  it('signale chaque type une seule fois', () => {
    const text = `sb_secret_AbCdEf12345678 sb_secret_ZyXwVu98765432 ${jwt({ role: 'service_role' })} ${jwt({ role: 'service_role' })}`;
    expect(findSecretKinds(text)).toEqual(['clé sb_secret_', 'JWT service_role']);
  });
  it('ignore une clé publishable', () => {
    expect(findSecretKinds('"sb_publishable_AbCdEf12345678"')).toEqual([]);
  });
});
