import { test } from "node:test";
import assert from "node:assert/strict";
import { stripJpegMetadata } from "./strip";

const seg = (marker: number, body: number[]) => [0xff, marker, ((body.length + 2) >> 8) & 0xff, (body.length + 2) & 0xff, ...body];

test("drops EXIF, IPTC and comments, keeps the rest", () => {
  const exif = seg(0xe1, [0x45, 0x78, 0x69, 0x66, 0, 0, 1, 2, 3]);
  const app0 = seg(0xe0, [0x4a, 0x46, 0x49, 0x46, 0]);
  const com = seg(0xfe, [65, 66]);
  const iptc = seg(0xed, [1, 2]);
  const dqt = seg(0xdb, [9, 9, 9]);
  const sos = [0xff, 0xda, 0, 4, 7, 7, 0x11, 0x22, 0xff, 0xd9];
  const jpeg = Uint8Array.from([0xff, 0xd8, ...app0, ...exif, ...com, ...iptc, ...dqt, ...sos]);
  const out = stripJpegMetadata(jpeg);
  assert.deepEqual([...out], [0xff, 0xd8, ...app0, ...dqt, ...sos]);
});

test("leaves non-JPEG and broken files alone", () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
  assert.equal(stripJpegMetadata(png), png);
  const broken = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff]);
  assert.equal(stripJpegMetadata(broken), broken);
});
