import { mkdirSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkGlob, checkPath } from '../../src/server/sandbox.js';
import { sandboxDenial } from '../../src/server/agent.js';

/**
 * Glob and Grep are auto-approved, so the sandbox is the only thing between
 * them and the files it refuses everywhere else. Before this file they
 * escaped it three ways (2026-12-20 review, C6): `~` was never expanded by
 * checkPath, Glob's `pattern` was never checked, and Grep's `glob` (which
 * overrides .gitignore) was never checked. Both directions are pinned: what
 * must be refused, and the everyday patterns that must still work.
 */

const room = realpathSync(mkdtempSync(join(tmpdir(), 'sandbox-glob-')));
mkdirSync(join(room, 'src'));

describe('checkPath expands ~ the way the tools that open the path do', () => {
  it.each(['~', '~/', '~/.ssh', '~/.config/gh/hosts.yml'])('refuses %s (the home directory, not <room>/~)', (p) => {
    expect(checkPath(p, room).allowed).toBe(false);
  });

  it('still allows an ordinary in-room path', () => {
    expect(checkPath('src/index.ts', room).allowed).toBe(true);
  });
});

describe('checkGlob', () => {
  it.each([
    '**/*.ts',
    'src/**/*.tsx',
    '*',
    '**/*',
    '*.json',
    '**/*.{ts,tsx}',
    'src/**/config.ts',
  ])('allows the everyday pattern %s', (pattern) => {
    expect(checkGlob(pattern, room).allowed).toBe(true);
  });

  it.each([
    ['/Users/someone/.ssh/*', 'an absolute pattern outside the room'],
    ['~/.config/*', 'a ~ pattern'],
    ['../**/*', 'a pattern that climbs out'],
    ['.env', 'an env file by name'],
    ['**/.env*', 'env files anywhere'],
    ['*.env', 'env files by suffix'],
    ['.e*', 'a prefix of .env'],
    ['[.]env', 'a character class spelling .env'],
    ['{.env,README.md}', 'a brace alternative naming .env'],
    ['**/id_*', 'ssh keys'],
    ['*rsa*', 'a fragment of id_rsa'],
    ['**/credentials', 'a credentials file'],
    ['**/.git/config', '.git/config through **'],
    ['.git/conf*', '.git/config by prefix'],
    ['.ssh/*', 'inside a sensitive directory'],
  ])('refuses %s (%s)', (pattern) => {
    expect(checkGlob(pattern, room).allowed).toBe(false);
  });

  it('resolves a relative pattern against the search base it is given', () => {
    expect(checkGlob('*.ts', room, 'src').allowed).toBe(true);
    expect(checkGlob('*.pem', room, '~/.config').allowed).toBe(false);
  });
});

describe('sandboxDenial at the agent seams', () => {
  it('refuses a Glob whose pattern lists the home directory', () => {
    expect(sandboxDenial('Glob', { pattern: '~/.ssh/*' }, room)).not.toBeNull();
    expect(sandboxDenial('Glob', { pattern: '/etc/*' }, room)).not.toBeNull();
  });

  it('refuses a Grep searching under ~', () => {
    expect(sandboxDenial('Grep', { pattern: 'token', path: '~/.config/gh' }, room)).not.toBeNull();
  });

  it('refuses a Grep whose glob names an env file', () => {
    expect(sandboxDenial('Grep', { pattern: 'API_KEY', glob: '.env' }, room)).not.toBeNull();
  });

  it("treats Grep's pattern as a regex over contents, never as a path", () => {
    // Searching the code for the text ".env" or "~/.ssh" is ordinary work.
    expect(sandboxDenial('Grep', { pattern: '.env' }, room)).toBeNull();
    expect(sandboxDenial('Grep', { pattern: '~/.ssh', glob: '**/*.ts' }, room)).toBeNull();
  });

  it('allows the everyday searches', () => {
    expect(sandboxDenial('Glob', { pattern: '**/*.ts' }, room)).toBeNull();
    expect(sandboxDenial('Glob', { pattern: '*.tsx', path: 'src' }, room)).toBeNull();
    expect(sandboxDenial('Grep', { pattern: 'retry', path: 'src', glob: '*.ts' }, room)).toBeNull();
  });
});
