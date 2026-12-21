import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { connect as tcpConnect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as Automerge from '@automerge/automerge';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createServer } from '../../src/server/index.js';
import { createRoom } from '../../src/server/rooms.js';
import { attachRoom, getRuntime } from '../../src/server/ws.js';
import { spawnAgent, stopAgent } from '../../src/server/fleet.js';
import { createDocRegistry, decodeChangeBundle, encodeChangeBundle } from '../../src/server/docs.js';
import { relayedResponseHeaders } from '../../src/relay/relayServer.js';

/**
 * One request from anyone used to end the whole server process, and with it
 * every room and every room's in-memory API key. Each case below is the exact
 * input a reviewer used to crash it (2026-12-20 review, C1-C5). In this
 * process a crash surfaces as a vitest "unhandled error", which fails the run;
 * each case also asks the server to answer /healthz afterwards.
 */

let port = 0;
let started: ReturnType<typeof createServer>;

beforeAll(async () => {
  started = createServer({ relay: true });
  await new Promise<void>((resolve) => {
    started.server.listen(0, '127.0.0.1', () => {
      port = (started.server.address() as { port: number }).port;
      resolve();
    });
  });
});

afterAll(() => started.server.close());

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function healthy(): Promise<boolean> {
  const res = await fetch(`http://127.0.0.1:${port}/healthz`);
  return res.status === 200;
}

/** A raw upgrade request followed by `tail`, in one write, on a bare TCP socket. */
function rawUpgrade(target: string, tail: Buffer = Buffer.alloc(0)): Promise<string> {
  return new Promise((resolve) => {
    const socket = tcpConnect(port, '127.0.0.1');
    let received = '';
    socket.on('data', (d) => (received += d.toString('latin1')));
    socket.on('error', () => undefined);
    socket.on('close', () => resolve(received));
    socket.on('connect', () => {
      const head =
        `GET ${target} HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
        `Sec-WebSocket-Key: ${randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\n\r\n`;
      socket.write(Buffer.concat([Buffer.from(head, 'latin1'), tail]));
      setTimeout(() => socket.destroy(), 400);
    });
  });
}

function stubbedRoom() {
  const room = createRoom({ apiKey: 'sk-ant-api03-TESTONLY-not-a-real-key', cwd: process.cwd(), repoUrl: null });
  attachRoom(room, undefined, {
    runQuery: (() => ({
      async *[Symbol.asyncIterator]() {
        /* the stub agent never emits */
      },
      interrupt: async () => undefined,
      setModel: async () => undefined,
      supportedModels: async () => [],
    })) as never,
  });
  return room;
}

describe('C1: a malformed WebSocket frame', () => {
  it('closes that socket and leaves the server running (unmasked client frame)', async () => {
    // A client frame must be masked; 0x81 0x02 "hi" is not. `ws` emits
    // 'error' for it, which with no listener was an uncaught exception.
    await rawUpgrade('/ws?room=nope&token=nope', Buffer.from([0x81, 0x02, 0x68, 0x69]));
    await pause(50);
    expect(await healthy()).toBe(true);
  });

  it('closes that socket and leaves the server running (invalid UTF-8 text)', async () => {
    const mask = Buffer.from([1, 2, 3, 4]);
    const payload = Buffer.from([0xff, 0xfe]).map((b, i) => b ^ (mask[i % 4] ?? 0));
    await rawUpgrade('/ws?room=nope&token=nope', Buffer.concat([Buffer.from([0x81, 0x82]), mask, payload]));
    await pause(50);
    expect(await healthy()).toBe(true);
  });
});

describe('C2: an upgrade whose target is not a URL', () => {
  it.each(['//[', '//%5B', '//a%00', '//%zz'])('refuses %s and keeps serving', async (target) => {
    await rawUpgrade(target);
    await pause(20);
    expect(await healthy()).toBe(true);
  });
});

describe('C3: a prompt to a stopped agent', () => {
  it('is refused with an error frame, and the server keeps running', async () => {
    const room = stubbedRoom();
    const runtime = getRuntime(room.id);
    if (runtime === undefined) throw new Error('runtime was not attached');
    const by = { participantId: 'p1', displayName: 'Ada' };
    const spawned = spawnAgent({ runtime, displayName: 'Helper', provider: 'anthropic', model: null, by });
    if (!spawned.ok) throw new Error(spawned.reason);
    expect(stopAgent({ runtime, agentId: spawned.agentId, by }).ok).toBe(true);

    const socket = new WebSocket(`ws://127.0.0.1:${port}/ws?room=${room.id}&token=${room.token}&name=Eve`);
    const frames: { kind: string; message?: string }[] = [];
    socket.on('message', (d) => frames.push(JSON.parse(String(d)) as { kind: string; message?: string }));
    await new Promise((resolve) => socket.on('open', resolve));
    socket.send(JSON.stringify({ kind: 'prompt', text: 'hello stopped agent', agentId: spawned.agentId }));
    await pause(150);

    expect(frames.some((f) => f.kind === 'error' && /stopped/i.test(f.message ?? ''))).toBe(true);
    expect(socket.readyState).toBe(WebSocket.OPEN);
    expect(await healthy()).toBe(true);
    socket.close();
  });

  it('is a no-op at the agent itself, so no other caller can hit the closed queue', () => {
    const room = stubbedRoom();
    const handle = getRuntime(room.id)?.getAgent();
    if (handle === undefined) throw new Error('no primary agent');
    handle.stop();
    expect(() =>
      handle.submit({ seq: 1, displayName: 'Ada', participantId: 'p1', text: 'after stop', wasDriver: true } as never),
    ).not.toThrow();
  });
});

describe('C4: a forged CRDT change', () => {
  function docRoom(content = 'hello\n') {
    const cwd = mkdtempSync(join(tmpdir(), 'crash-docs-'));
    writeFileSync(join(cwd, 'a.ts'), content);
    return { cwd, room: createRoom({ apiKey: 'sk-ant-api03-TESTONLY', cwd, repoUrl: null }) };
  }

  it.each([
    ['a number', (d: { text: unknown }) => void (d.text = 5)],
    ['a map', (d: { text: unknown }) => void (d.text = { a: 1 })],
    ['nothing', (d: { text?: unknown }) => void delete d.text],
  ])('that makes the text %s is refused, and the flush timer never throws', async (_label, mutate) => {
    const { room } = docRoom();
    const docs = createDocRegistry(() => undefined, { flushDebounceMs: 20 });
    const { payload } = await docs.open(room, 'a.ts', 'attacker');
    let client = Automerge.init<{ text: unknown }>();
    [client] = Automerge.applyChanges(client, decodeChangeBundle(payload));
    const forged = Automerge.change(client, mutate as never);
    const change = Automerge.getLastLocalChange(forged);
    if (change === undefined) throw new Error('no change produced');

    await expect(docs.applySync(room, 'a.ts', encodeChangeBundle([change]), 'attacker')).rejects.toThrow(/text/);
    await pause(80); // past the debounce: an uncaught throw here would fail the run
  });

  it('a file that cannot be written does not throw from the flush timer', async () => {
    const { cwd, room } = docRoom();
    chmodSync(join(cwd, 'a.ts'), 0o444);
    const docs = createDocRegistry(() => undefined, { flushDebounceMs: 20 });
    const { payload } = await docs.open(room, 'a.ts', 'ada');
    let client = Automerge.init<{ text: string }>();
    [client] = Automerge.applyChanges(client, decodeChangeBundle(payload));
    const edited = Automerge.change(client, (d) => Automerge.splice(d, ['text'], 0, 0, 'x'));
    const change = Automerge.getLastLocalChange(edited);
    if (change === undefined) throw new Error('no change produced');
    await docs.applySync(room, 'a.ts', encodeChangeBundle([change]), 'ada');
    await pause(80);
    chmodSync(join(cwd, 'a.ts'), 0o644);
  });
});

describe('C5: frames from a web-share host', () => {
  const hash = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');

  it('a header value with a NUL is dropped, not passed to Headers.set', () => {
    const headers = relayedResponseHeaders({ etag: '"a\u0000b"', 'last-modified': 'ok' });
    expect(headers.get('etag')).toBeNull();
    expect(headers.get('last-modified')).toBe('ok');
  });

  it('a close reason over 123 bytes is cut by bytes, and the relay keeps running', async () => {
    const roomId = `room_${randomBytes(4).toString('hex')}`;
    const token = randomBytes(16).toString('hex');
    const host = new WebSocket(`ws://127.0.0.1:${port}/relay/host`);
    await new Promise((resolve) => host.on('open', resolve));
    host.on('message', (data) => {
      const frame = JSON.parse(String(data)) as { t: string; id?: string };
      if (frame.t === 'ws_open') {
        // 100 characters, 200 bytes: within the old 120-character cut, over
        // the 123-byte limit `ws.close` enforces with a throw.
        host.send(JSON.stringify({ t: 'ws_close', id: frame.id, code: 4000, reason: 'é'.repeat(100) }));
      }
    });
    host.send(JSON.stringify({ t: 'register', v: 1, roomId, tokenHash: hash(token) }));
    await pause(100);

    const guest = new WebSocket(`ws://127.0.0.1:${port}/ws?room=${roomId}&token=${token}&name=x`);
    guest.on('error', () => undefined);
    const closed = await new Promise<{ code: number; reason: string }>((resolve) =>
      guest.on('close', (code, reason) => resolve({ code, reason: String(reason) })),
    );
    expect(Buffer.byteLength(closed.reason, 'utf8')).toBeLessThanOrEqual(123);
    expect(closed.reason.startsWith('éé')).toBe(true);
    expect(await healthy()).toBe(true);
    host.close();
  });
});
