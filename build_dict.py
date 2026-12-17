#!/usr/bin/env python3
"""memo.txt 의 단어 목록을 해시값으로 바꿔 dict.js 를 만듭니다.

사용법:  python3 build_dict.py
- memo.txt: 한 줄에 단어 하나. 빈 줄과 # 로 시작하는 줄은 무시합니다.
- dict.js : 단어 대신 숫자(해시)만 들어 있으므로 깃허브에 올려도 단어가 바로 읽히지 않습니다.
"""
import json
import re
import struct
import unicodedata
from pathlib import Path

SEED = 20270101
ROOT = Path(__file__).resolve().parent


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFC", text).lower()
    return re.sub("[\u200b-\u200f\u2060\ufeff]", "", text)


def units(text: str):
    """JavaScript 의 charCodeAt 과 같은 UTF-16 코드 단위 목록."""
    raw = text.encode("utf-16-le")
    return struct.unpack("<%dH" % (len(raw) // 2), raw)


def imul(a: int, b: int) -> int:
    return (a * b) & 0xFFFFFFFF


def cyrb53(text: str, seed: int = 0) -> int:
    h1 = (0xDEADBEEF ^ seed) & 0xFFFFFFFF
    h2 = (0x41C6CE57 ^ seed) & 0xFFFFFFFF
    for ch in units(text):
        h1 = imul(h1 ^ ch, 2654435761)
        h2 = imul(h2 ^ ch, 1597334677)
    h1 = imul(h1 ^ (h1 >> 16), 2246822507) ^ imul(h2 ^ (h2 >> 13), 3266489909)
    h2 = imul(h2 ^ (h2 >> 16), 2246822507) ^ imul(h1 ^ (h1 >> 13), 3266489909)
    h1 &= 0xFFFFFFFF
    h2 &= 0xFFFFFFFF
    return 4294967296 * (2097151 & h2) + h1


def main():
    memo = ROOT / "memo.txt"
    if not memo.exists():
        raise SystemExit("memo.txt 가 없습니다.")
    words = []
    for line in memo.read_text(encoding="utf-8").splitlines():
        line = line.strip().lstrip("?")
        if not line or line.startswith("#"):
            continue
        word = normalize(line)
        if word and word not in words:
            words.append(word)

    hashes = sorted({cyrb53(w, SEED) for w in words})
    lengths = sorted({len(units(w)) for w in words})
    data = {"s": SEED, "l": lengths, "h": hashes}
    out = ROOT / "dict.js"
    out.write_text("window.DOSECHO_DICT=" + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(words)}개 단어 -> {out.name} ({len(hashes)}개 해시)")


if __name__ == "__main__":
    main()
