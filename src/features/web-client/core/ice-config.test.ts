/** @jest-environment node */
import { expect, test } from '@jest/globals';
import {
  DEFAULT_ICE_SERVERS,
  formatIceServersText,
  parseIceServersText,
} from './ice-config';

test('parses STUN and credentialed TURN lines and rejects browser-incompatible entries', () => {
  expect(parseIceServersText('stun:stun.example.test:3478')).toEqual([
    { urls: 'stun:stun.example.test:3478' },
  ]);
  expect(
    parseIceServersText(
      [
        'stun:stun.example.test:3478',
        'stun:stun.example.test.:3478',
        'stun:[2001:db8::1]:3478',
        'turn:turn.example.test:3478 user secret',
        'turns:[2001:db8::1]:5349?transport=tcp bob pass',
      ].join('\n'),
    ),
  ).toEqual([
    { urls: 'stun:stun.example.test:3478' },
    { urls: 'stun:stun.example.test.:3478' },
    { urls: 'stun:[2001:db8::1]:3478' },
    {
      urls: 'turn:turn.example.test:3478',
      username: 'user',
      credential: 'secret',
    },
    {
      urls: 'turns:[2001:db8::1]:5349?transport=tcp',
      username: 'bob',
      credential: 'pass',
    },
  ]);
});

test('ignores blank lines and invalid Chrome-rejected entries', () => {
  expect(
    parseIceServersText(
      [
        '',
        '  ',
        'http://evil.test',
        'turn:example.com:3478',
        'stun:example.com:99999',
        'stun:example.com:abc',
        'stun:example.com/path',
        'stun:good.test:3478',
      ].join('\n'),
    ),
  ).toEqual([{ urls: 'stun:good.test:3478' }]);
});

test('allows TURN transport query per RFC 7065', () => {
  expect(
    parseIceServersText(
      'turn:turn.example.test:3478?transport=tcp user secret',
    ),
  ).toEqual([
    {
      urls: 'turn:turn.example.test:3478?transport=tcp',
      username: 'user',
      credential: 'secret',
    },
  ]);
  expect(parseIceServersText('stun:stun.example.test:3478?x=1')).toEqual([]);
});

test('round-trips through format and parse and exposes four built-in STUN defaults', () => {
  const servers = [
    { urls: 'stun:stun.example.test:3478' },
    {
      urls: 'turn:turn.example.test:3478',
      username: 'u',
      credential: 'c',
    },
  ];
  expect(parseIceServersText(formatIceServersText(servers))).toEqual(servers);
  expect(DEFAULT_ICE_SERVERS).toHaveLength(4);
  expect(DEFAULT_ICE_SERVERS[0].urls).toBe('stun:stun.cloudflare.com:3478');
});
