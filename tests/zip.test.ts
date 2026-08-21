import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { crc32, zipBytes } from '../lib/zip.ts';

const utf8 = (s: string) => new TextEncoder().encode(s);

// ---------------------------------------------------------------------------
// CRC-32 — checked against published values, not against our own output
// ---------------------------------------------------------------------------

test('crc32 matches the reference value for "123456789"', () => {
  // The standard check value for CRC-32/ISO-HDLC, quoted in every catalogue of
  // CRC parameters. If this passes, the polynomial and bit order are right.
  assert.equal(crc32(utf8('123456789')), 0xcbf43926);
});

test('crc32 of an empty input is zero', () => {
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('crc32 returns an unsigned value', () => {
  // The intermediate arithmetic uses signed 32-bit operations, so a missing
  // >>> 0 shows up here as a negative number rather than anywhere obvious.
  const values = ['a', 'hello world', 'page-1.jpg', 'àéî'].map((s) =>
    crc32(utf8(s)),
  );
  for (const v of values) {
    assert.ok(v >= 0, `expected unsigned, got ${v}`);
    assert.ok(Number.isInteger(v));
  }
});

test('crc32 detects a single flipped bit', () => {
  const a = utf8('the quick brown fox');
  const b = utf8('the quick brown foy');
  assert.notEqual(crc32(a), crc32(b));
});

// ---------------------------------------------------------------------------
// Archive structure
// ---------------------------------------------------------------------------

function readU32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(
    offset,
    true,
  );
}

function readU16(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(
    offset,
    true,
  );
}

test('archive starts with the local file header signature', () => {
  const zip = zipBytes([{ name: 'a.txt', data: utf8('hello') }]);
  assert.equal(readU32(zip, 0), 0x04034b50);
});

test('end record reports the correct entry count', () => {
  const zip = zipBytes([
    { name: 'one.txt', data: utf8('1') },
    { name: 'two.txt', data: utf8('2') },
    { name: 'three.txt', data: utf8('3') },
  ]);

  // The end record is the last 22 bytes when there is no archive comment.
  const end = zip.length - 22;
  assert.equal(readU32(zip, end), 0x06054b50, 'end signature');
  assert.equal(readU16(zip, end + 8), 3, 'entries on this disk');
  assert.equal(readU16(zip, end + 10), 3, 'entries total');
});

test('the central directory offset in the end record points at the directory', () => {
  // This is the field that breaks archives when it is computed from the
  // writer position after the end record has already started being written.
  const zip = zipBytes([
    { name: 'a.txt', data: utf8('aaaa') },
    { name: 'b.txt', data: utf8('bbbbbbbb') },
  ]);

  const end = zip.length - 22;
  const directorySize = readU32(zip, end + 12);
  const directoryStart = readU32(zip, end + 16);

  assert.equal(readU32(zip, directoryStart), 0x02014b50, 'directory signature');
  assert.equal(
    directoryStart + directorySize,
    end,
    'directory should end exactly where the end record begins',
  );
});

test('stored entries are not compressed, so sizes match the input', () => {
  const data = utf8('x'.repeat(500));
  const zip = zipBytes([{ name: 'x.txt', data }]);

  assert.equal(readU16(zip, 8), 0, 'method should be store');
  assert.equal(readU32(zip, 18), data.length, 'compressed size');
  assert.equal(readU32(zip, 22), data.length, 'uncompressed size');
});

test('the UTF-8 flag is set so non-ASCII names survive', () => {
  const zip = zipBytes([{ name: 'पेज-1.jpg', data: utf8('x') }]);
  const flags = readU16(zip, 6);
  assert.equal(flags & 0x0800, 0x0800, 'bit 11 should be set');
});

test('an empty archive is still a valid one', () => {
  const zip = zipBytes([]);
  assert.equal(zip.length, 22);
  assert.equal(readU32(zip, 0), 0x06054b50);
  assert.equal(readU16(zip, 8), 0);
});

// ---------------------------------------------------------------------------
// The test that actually matters: can a real extractor read it?
//
// Everything above checks our bytes against our own reading of the spec. If we
// misunderstood the spec, those tests agree with the mistake. Handing the file
// to an independent implementation is the only check that does not share our
// assumptions.
// ---------------------------------------------------------------------------

test('a real unzip implementation can extract the archive', (t) => {
  let dir: string;
  try {
    dir = mkdtempSync(join(tmpdir(), 'kaamdost-zip-'));
  } catch {
    t.skip('cannot create a temp directory here');
    return;
  }

  try {
    execFileSync('python3', ['-c', 'import zipfile'], { stdio: 'ignore' });
  } catch {
    t.skip('python3 with zipfile is unavailable');
    rmSync(dir, { recursive: true, force: true });
    return;
  }

  try {
    const files = [
      { name: 'page-1.txt', body: 'first page' },
      { name: 'page-2.txt', body: 'second page, a little longer' },
      { name: 'नाम.txt', body: 'non-ascii filename' },
    ];

    const archive = join(dir, 'out.zip');
    writeFileSync(
      archive,
      zipBytes(files.map((f) => ({ name: f.name, data: utf8(f.body) }))),
    );

    // testzip() verifies every CRC; namelist and read() confirm the directory
    // and the offsets actually resolve to the right bytes.
    const script = `
import json, zipfile
with zipfile.ZipFile(${JSON.stringify(archive)}) as z:
    bad = z.testzip()
    out = {"bad": bad, "names": z.namelist(),
           "bodies": [z.read(n).decode() for n in z.namelist()]}
print(json.dumps(out))
`;
    const raw = execFileSync('python3', ['-c', script], { encoding: 'utf8' });
    const result = JSON.parse(raw) as {
      bad: string | null;
      names: string[];
      bodies: string[];
    };

    assert.equal(result.bad, null, 'no entry should fail its CRC check');
    assert.deepEqual(result.names, files.map((f) => f.name));
    assert.deepEqual(result.bodies, files.map((f) => f.body));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('binary content round-trips through a real extractor unchanged', (t) => {
  let dir: string;
  try {
    dir = mkdtempSync(join(tmpdir(), 'kaamdost-zip-bin-'));
  } catch {
    t.skip('cannot create a temp directory here');
    return;
  }

  try {
    execFileSync('python3', ['-c', 'import zipfile'], { stdio: 'ignore' });
  } catch {
    t.skip('python3 with zipfile is unavailable');
    rmSync(dir, { recursive: true, force: true });
    return;
  }

  try {
    // Real output is JPEG data, so bytes above 0x7F and embedded zeros have to
    // survive. Text-only tests would not catch an encoding mistake here.
    const data = new Uint8Array(1024);
    for (let i = 0; i < data.length; i++) data[i] = (i * 37) % 256;

    const archive = join(dir, 'bin.zip');
    writeFileSync(archive, zipBytes([{ name: 'page-1.jpg', data }]));

    const script = `
import zipfile, sys
with zipfile.ZipFile(${JSON.stringify(archive)}) as z:
    sys.stdout.buffer.write(z.read("page-1.jpg"))
`;
    const extracted = execFileSync('python3', ['-c', script], {
      maxBuffer: 1 << 20,
    });

    assert.equal(extracted.length, data.length);
    assert.ok(
      Buffer.from(data).equals(extracted),
      'extracted bytes should be identical to the input',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
