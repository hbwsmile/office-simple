#!/usr/bin/env python3
"""Drop bogus HIGHLOW relocations that GNU ld writes into x64 .text.

Rust 1.101 with Binutils older than 2.44 can mark ordinary [reg+disp32]
field offsets as HIGHLOW. Windows then adds the ASLR delta to those
displacements, and the process crashes with 0xc0000005 before main.
x64 images should relocate addresses with DIR64, not HIGHLOW.
"""

import struct
import sys
from pathlib import Path


def scrub(path: Path) -> int:
    data = bytearray(path.read_bytes())
    if data[:2] != b"MZ":
        return 0
    e_lfanew = struct.unpack_from("<I", data, 0x3C)[0]
    if data[e_lfanew : e_lfanew + 4] != b"PE\0\0":
        return 0
    machine = struct.unpack_from("<H", data, e_lfanew + 4)[0]
    if machine != 0x8664:
        return 0
    nsec = struct.unpack_from("<H", data, e_lfanew + 6)[0]
    opt_size = struct.unpack_from("<H", data, e_lfanew + 20)[0]
    opt = e_lfanew + 24
    if struct.unpack_from("<H", data, opt)[0] != 0x20B:
        return 0
    sec = opt + opt_size
    sections = []
    text = None
    reloc = None
    for i in range(nsec):
        off = sec + i * 40
        name = bytes(data[off : off + 8]).split(b"\0", 1)[0]
        vsize, va, raw_size, raw_ptr = struct.unpack_from("<IIII", data, off + 8)
        sections.append((va, vsize, raw_ptr, raw_size))
        if name == b".text":
            text = (va, va + max(vsize, raw_size))
        if name == b".reloc":
            reloc = (raw_ptr, raw_size)
    if text is None or reloc is None:
        return 0

    def rva_to_off(rva: int) -> int | None:
        for va, vsize, raw_ptr, raw_size in sections:
            if va <= rva < va + max(vsize, raw_size):
                return raw_ptr + (rva - va)
        return None

    reloc_rva, reloc_size = struct.unpack_from("<II", data, opt + 112 + 5 * 8)
    if not reloc_rva or not reloc_size:
        return 0
    off = rva_to_off(reloc_rva)
    if off is None:
        return 0
    end = off + reloc_size
    removed = 0
    while off + 8 <= end:
        page, size = struct.unpack_from("<II", data, off)
        if size < 8:
            break
        count = (size - 8) // 2
        for i in range(count):
            entry_off = off + 8 + i * 2
            entry = struct.unpack_from("<H", data, entry_off)[0]
            kind = entry >> 12
            addr = page + (entry & 0xFFF)
            if kind == 3 and text[0] <= addr < text[1]:
                # IMAGE_REL_BASED_ABSOLUTE is padding and is ignored by the loader.
                struct.pack_into("<H", data, entry_off, 0)
                removed += 1
        off += size
    if removed:
        path.write_bytes(data)
    return removed


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("usage: scrub-gnu-relocs.py <exe>")
    path = Path(sys.argv[1])
    removed = scrub(path)
    print(f"scrubbed {removed} .text HIGHLOW relocations from {path}")


if __name__ == "__main__":
    main()
