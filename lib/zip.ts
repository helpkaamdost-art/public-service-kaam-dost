/**
 * A minimal ZIP writer, store method only.
 *
 * ## Why not JSZip
 *
 * Converting a 30-page PDF produces 30 images. Triggering 30 downloads works,
 * but browsers throttle rapid successive downloads and several will be dropped
 * silently — the user gets 11 files and no explanation. One archive is the
 * right answer.
 *
 * JSZip would do this in three lines and cost roughly 100KB, which on a site
 * whose whole argument is "this loads fast on a phone" is a poor trade for a
 * feature most visitors never touch. The alternative is about eighty lines,
 * because we do not need the hard part:
 *
 * ZIP's compression (deflate) is the complex piece. We are archiving JPEGs and
 * PNGs, which are already compressed — deflating them again typically saves
 * under 1% and costs real CPU time. So every entry is stored uncompressed, and
 * what remains is header layout and a checksum.
 *
 * ## Limits, stated plainly
 *
 * This writes the original ZIP format, not ZIP64. That caps the archive at 4GB
 * and 65,535 entries, both far beyond what a browser tab can hold in memory
 * anyway. Filenames are encoded as UTF-8 with the language-encoding flag set,
 * which is what every modern extractor expects.
 */

/** CRC-32 table, built once on first use rather than shipped as 2KB of source. */
let crcTable: Uint32Array | null = null;

function getCrcTable(): Uint32Array {
  if (crcTable) return crcTable;

  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      // 0xEDB88320 is the reversed form of the standard CRC-32 polynomial.
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }

  crcTable = table;
  return table;
}

/** CRC-32 as required by the ZIP spec. Returns an unsigned 32-bit value. */
export function crc32(bytes: Uint8Array): number {
  const table = getCrcTable();
  let crc = 0xffffffff;

  for (let i = 0; i < bytes.length; i++) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntry {
  /** Path inside the archive. Forward slashes only, even on Windows. */
  name: string;
  data: Uint8Array;
}

/**
 * MS-DOS date and time, which is what ZIP stores.
 *
 * <p>Two oddities worth knowing rather than rediscovering: the year is counted
 * from 1980, and seconds are stored in a 5-bit field, so they are halved and
 * the archive can be two seconds out. Both are in the 1989 spec and every
 * extractor expects them.
 */
function dosDateTime(date: Date): { time: number; date: number } {
  const year = Math.max(1980, date.getFullYear());

  return {
    time:
      (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    date:
      ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

/**
 * Sequential little-endian writer. ZIP is little-endian throughout.
 *
 * <p>The fields are declared explicitly rather than as constructor parameter
 * properties, because those need real code generation and the test runner
 * strips types without compiling them.
 */
class ByteWriter {
  // Typed over ArrayBuffer rather than ArrayBufferLike so the result can be
  // handed straight to a Blob — BlobPart excludes SharedArrayBuffer-backed
  // views, and the plain Uint8Array default admits them.
  readonly bytes: Uint8Array<ArrayBuffer>;
  private view: DataView;
  private offset = 0;

  constructor(bytes: Uint8Array<ArrayBuffer>) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  u16(value: number): void {
    this.view.setUint16(this.offset, value, true);
    this.offset += 2;
  }

  u32(value: number): void {
    this.view.setUint32(this.offset, value >>> 0, true);
    this.offset += 4;
  }

  raw(value: Uint8Array): void {
    this.bytes.set(value, this.offset);
    this.offset += value.length;
  }

  get position(): number {
    return this.offset;
  }
}

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_END = 0x06054b50;

/** Bit 11 tells the extractor the filename is UTF-8 rather than CP437. */
const FLAG_UTF8 = 0x0800;
const METHOD_STORE = 0;

/**
 * Builds a ZIP archive in memory.
 *
 * <p>The layout is: every file's data preceded by a local header, then a
 * central directory repeating that information, then a record saying where the
 * directory starts. Extractors read the end first and work backwards, which is
 * why the trailing record has to carry the directory's offset and size.
 */
export function zipBytes(
  entries: ZipEntry[],
  now: Date = new Date(),
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const { time, date } = dosDateTime(now);

  const prepared = entries.map((entry) => ({
    nameBytes: encoder.encode(entry.name),
    data: entry.data,
    crc: crc32(entry.data),
  }));

  const LOCAL_HEADER = 30;
  const CENTRAL_HEADER = 46;
  const END_RECORD = 22;

  const localSize = prepared.reduce(
    (sum, e) => sum + LOCAL_HEADER + e.nameBytes.length + e.data.length,
    0,
  );
  const centralSize = prepared.reduce(
    (sum, e) => sum + CENTRAL_HEADER + e.nameBytes.length,
    0,
  );

  const writer = new ByteWriter(new Uint8Array(localSize + centralSize + END_RECORD));

  // --- local headers, each immediately followed by its file data ---
  const localOffsets: number[] = [];

  for (const entry of prepared) {
    localOffsets.push(writer.position);

    writer.u32(SIG_LOCAL);
    writer.u16(20); // version needed: 2.0
    writer.u16(FLAG_UTF8);
    writer.u16(METHOD_STORE);
    writer.u16(time);
    writer.u16(date);
    writer.u32(entry.crc);
    writer.u32(entry.data.length); // compressed size — same, stored
    writer.u32(entry.data.length); // uncompressed size
    writer.u16(entry.nameBytes.length);
    writer.u16(0); // no extra field
    writer.raw(entry.nameBytes);
    writer.raw(entry.data);
  }

  // --- central directory ---
  const centralStart = writer.position;

  prepared.forEach((entry, i) => {
    writer.u32(SIG_CENTRAL);
    writer.u16(20); // version made by
    writer.u16(20); // version needed
    writer.u16(FLAG_UTF8);
    writer.u16(METHOD_STORE);
    writer.u16(time);
    writer.u16(date);
    writer.u32(entry.crc);
    writer.u32(entry.data.length);
    writer.u32(entry.data.length);
    writer.u16(entry.nameBytes.length);
    writer.u16(0); // extra field length
    writer.u16(0); // comment length
    writer.u16(0); // disk number
    writer.u16(0); // internal attributes
    writer.u32(0); // external attributes
    writer.u32(localOffsets[i]);
    writer.raw(entry.nameBytes);
  });

  // --- end of central directory ---
  //
  // The directory size is taken from the figure computed up front, not from
  // the writer's current position — by the time this record is being written
  // the position has already moved past the start of the record itself.
  writer.u32(SIG_END);
  writer.u16(0); // this disk
  writer.u16(0); // disk holding the directory
  writer.u16(prepared.length); // entries on this disk
  writer.u16(prepared.length); // entries total
  writer.u32(centralSize);
  writer.u32(centralStart);
  writer.u16(0); // archive comment length

  return writer.bytes;
}

/**
 * Same thing as a Blob, ready to hand to a download link.
 *
 * <p>Kept separate from {@link zipBytes} so the byte layout can be unit tested
 * in Node, where Blob exists but adds an async hop for no benefit.
 */
export function createZip(entries: ZipEntry[], now: Date = new Date()): Blob {
  return new Blob([zipBytes(entries, now)], { type: 'application/zip' });
}
