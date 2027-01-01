import { describe, expect, test } from 'vitest';
import { contentSecurityPolicy, createNonce } from '@/shared/security/content-security-policy';

describe('contentSecurityPolicy', () => {
  test('It only allows the scripts that carry the nonce', () => {
    const policy = contentSecurityPolicy('abc', false);

    expect(policy).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic';");
    expect(policy).toContain("default-src 'self'");
  });

  test('It allows eval only in development', () => {
    expect(contentSecurityPolicy('abc', true)).toContain("'unsafe-eval'");
    expect(contentSecurityPolicy('abc', false)).not.toContain("'unsafe-eval'");
  });

  test('It keeps the page out of frames and its forms inside the site', () => {
    const policy = contentSecurityPolicy('abc', false);

    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("form-action 'self'");
    expect(policy).toContain("object-src 'none'");
  });
});

describe('createNonce', () => {
  test('It is different every time', () => {
    expect(createNonce()).not.toBe(createNonce());
  });
});
