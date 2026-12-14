/// <reference types="node" />
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { STATIC_CAMPAIGN_CATALOG } from './campaign-catalog';

const PUBLIC_DIRECTORY = resolve(process.cwd(), 'public');
const SOURCES_CAMPAIGNS_DIRECTORY = resolve(process.cwd(), '.sources/data/campaigns');
const SOURCE_COVER_FILENAMES = ['cover_en.webp', 'cover_es.webp'] as const;

const SOURCE_CAMPAIGN_FOLDERS = existsSync(SOURCES_CAMPAIGNS_DIRECTORY)
  ? readdirSync(SOURCES_CAMPAIGNS_DIRECTORY, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^\d{3}-/.test(entry.name))
      .map((entry) => entry.name)
      .sort()
  : [];

function ascii(bytes: Uint8Array, start: number, end: number): string {
  let text = '';
  for (let index = start; index < end; index += 1) {
    text += String.fromCharCode(bytes[index]);
  }
  return text;
}

function expectNonEmptyFile(filePath: string): void {
  expect(existsSync(filePath), `missing cover file: ${filePath}`).toBe(true);

  const stats = statSync(filePath);
  expect(stats.isFile(), `cover path is not a file: ${filePath}`).toBe(true);
  expect(stats.size, `cover file is empty: ${filePath}`).toBeGreaterThan(0);
}

function expectWebpHeader(filePath: string, bytes: Uint8Array): void {
  expect(ascii(bytes, 0, 4), `missing RIFF header in: ${filePath}`).toBe('RIFF');
  expect(ascii(bytes, 8, 12), `missing WEBP header in: ${filePath}`).toBe('WEBP');
}

function readWebpBytes(filePath: string): Uint8Array {
  expectNonEmptyFile(filePath);

  const bytes = readFileSync(filePath);
  expectWebpHeader(filePath, bytes);
  return bytes;
}

function readUInt16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUInt24LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

function readUInt32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

type WebpDimensions = { width: number; height: number };

function parseWebpDimensions(bytes: Uint8Array): WebpDimensions | null {
  if (bytes.length < 16) {
    return null;
  }

  switch (ascii(bytes, 12, 16)) {
    case 'VP8X': {
      if (bytes.length < 30) {
        return null;
      }
      return {
        width: 1 + readUInt24LE(bytes, 24),
        height: 1 + readUInt24LE(bytes, 27),
      };
    }
    case 'VP8L': {
      if (bytes.length < 25) {
        return null;
      }
      const bits = readUInt32LE(bytes, 21);
      return {
        width: 1 + (bits & 0x3fff),
        height: 1 + ((bits >> 14) & 0x3fff),
      };
    }
    case 'VP8 ': {
      if (bytes.length < 30) {
        return null;
      }
      return {
        width: readUInt16LE(bytes, 26) & 0x3fff,
        height: readUInt16LE(bytes, 28) & 0x3fff,
      };
    }
    default:
      return null;
  }
}

describe('static campaign cover assets', () => {
  for (const entry of STATIC_CAMPAIGN_CATALOG) {
    describe(`${entry.campaignId} (${entry.campaignSpanishName})`, () => {
      const coverPath = resolve(PUBLIC_DIRECTORY, `.${entry.coverUrl}`);

      it('exists under public/ as a non-empty file', () => {
        expectNonEmptyFile(coverPath);
      });

      it('is a real WebP image (RIFF....WEBP header)', () => {
        expect(existsSync(coverPath), `missing cover file: ${coverPath}`).toBe(true);

        const bytes = readFileSync(coverPath);
        expectWebpHeader(coverPath, bytes);
      });

      it('has a square native canvas (width === height)', () => {
        const bytes = readWebpBytes(coverPath);
        const dimensions = parseWebpDimensions(bytes);

        if (dimensions === null) {
          throw new Error(
            `unknown or unsupported WebP chunk '${ascii(bytes, 12, 16)}' in ${coverPath}`,
          );
        }

        expect(dimensions.width, `cover is not square: ${coverPath}`).toBe(dimensions.height);
      });
    });
  }
});

describe('source campaign cover assets', () => {
  it('discovers campaign folders matching ^\\d{3}- under .sources/data/campaigns', () => {
    expect(
      SOURCE_CAMPAIGN_FOLDERS.length,
      `no campaign folders found in ${SOURCES_CAMPAIGNS_DIRECTORY}`,
    ).toBeGreaterThan(0);
  });

  for (const folder of SOURCE_CAMPAIGN_FOLDERS) {
    describe(folder, () => {
      for (const filename of SOURCE_COVER_FILENAMES) {
        it(`${filename} exists as a non-empty WebP image`, () => {
          const coverPath = resolve(SOURCES_CAMPAIGNS_DIRECTORY, folder, filename);
          readWebpBytes(coverPath);
        });
      }
    });
  }
});
