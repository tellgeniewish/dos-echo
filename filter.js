// 입력 안에 금지어가 "포함"되어 있는지 검사합니다. 단어 목록 대신 해시값(dict.js)만 사용합니다.
(() => {
    const dict = window.DOSECHO_DICT || { s: 0, l: [], h: [] };
    const hashes = new Set(dict.h);

    function cyrb53(str, seed) {
        let h1 = (0xdeadbeef ^ seed) >>> 0;
        let h2 = (0x41c6ce57 ^ seed) >>> 0;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return 4294967296 * (2097151 & h2) + (h1 >>> 0);
    }

    function normalize(text) {
        return String(text).normalize("NFC").toLowerCase().replace(/[\u200b-\u200f\u2060\ufeff]/g, "");
    }

    function has(text) {
        if (!hashes.size) return false;
        const value = normalize(text);
        for (const length of dict.l) {
            for (let i = 0; i + length <= value.length; i++) {
                if (hashes.has(cyrb53(value.substr(i, length), dict.s))) return true;
            }
        }
        return false;
    }

    window.DosFilter = { has };
})();
