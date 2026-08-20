import { describe, it, expect } from 'vitest';
import { buildZip } from '../zip-store';

describe('buildZip', () => {
  it('writes a valid store-method zip with the file payload', async () => {
    const payload = new TextEncoder().encode('hello-accident');
    const zip = buildZip([{ name: 'notes/hello.txt', data: payload }]);

    expect(zip[0]).toBe(0x50); // P
    expect(zip[1]).toBe(0x4b); // K
    expect(zip.byteLength).toBeGreaterThan(payload.byteLength);

    const text = new TextDecoder().decode(zip);
    expect(text).toContain('notes/hello.txt');
    expect(text).toContain('hello-accident');
  });
});
