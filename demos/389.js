/**
 * Interactive visualization for LeetCode #389: Find the Difference.
 * Grounded strictly in `0/389. Find the Difference.md`:
 *   - int xorResult = 0;
 *   - for (char ch : s) xorResult ^= ch;
 *   - for (char ch : t) xorResult ^= ch;
 *   - return static_cast<char>(xorResult);
 */

function toBinary8(val) {
    return (val & 0xff).toString(2).padStart(8, "0");
}

function formatChar(code) {
    if (code === 0) return "'\\0' (0)";
    if (code >= 32 && code <= 126) return `'${String.fromCharCode(code)}' (${code})`;
    return `code ${code}`;
}

export default {
    id: 389,
    title: "389. Find the Difference — Bitwise XOR",
    subtitle:
        "XORs every character in `s` and `t` into `xorResult`; matching pairs cancel (`a ^ a = 0`), leaving only the extra character.",
    presets: [
        { name: "Example 1", input: { s: "abcd", t: "abcde" } },
        { name: "Shuffled Duplicate", input: { s: "ae", t: "aea" } },
        { name: "Empty s", input: { s: "", t: "y" } },
        { name: "Longer Shuffled", input: { s: "coding", t: "gdincxo" } },
    ],
    fields: [
        { key: "s", label: "s (original string)", type: "text", placeholder: "abcd" },
        { key: "t", label: "t (shuffled s + 1 char)", type: "text", placeholder: "abcde" },
    ],
    code: [
        "int xorResult = 0;",
        "",
        "for (char ch : s)",
        "    xorResult ^= ch;",
        "",
        "for (char ch : t)",
        "    xorResult ^= ch;",
        "",
        "return static_cast<char>(xorResult);",
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 5);
        const sArr = [];
        for (let i = 0; i < len; i += 1) {
            sArr.push(String.fromCharCode(97 + Math.floor(Math.random() * 26)));
        }
        const tArr = [...sArr];
        const extra = String.fromCharCode(97 + Math.floor(Math.random() * 26));
        tArr.splice(Math.floor(Math.random() * (tArr.length + 1)), 0, extra);
        for (let i = tArr.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = tArr[i];
            tArr[i] = tArr[j];
            tArr[j] = tmp;
        }
        return { s: sArr.join(""), t: tArr.join("") };
    },
    trace(input) {
        const s = typeof input?.s === "string" ? input.s : "";
        const t = typeof input?.t === "string" ? input.t : "";

        if (t.length !== s.length + 1) {
            throw new Error("String t must have length exactly s.length + 1.");
        }
        if (t.length > 24) {
            throw new Error("Please keep t length at most 24 characters for clear display.");
        }

        const freq = new Map();
        for (const ch of s) {
            freq.set(ch, (freq.get(ch) || 0) + 1);
        }
        for (const ch of t) {
            freq.set(ch, (freq.get(ch) || 0) - 1);
        }
        let negCount = 0;
        let posCount = 0;
        for (const delta of freq.values()) {
            if (delta === -1) negCount += 1;
            else if (delta !== 0) posCount += 1;
        }
        if (negCount !== 1 || posCount !== 0) {
            throw new Error("t must be a permutation of s with exactly one extra character added.");
        }

        const steps = [];
        let xorResult = 0;

        const makeViews = (sIdx, tIdx, done, noteChar = null) => {
            const sItems = [...s].map((ch, idx) => ({
                value: ch,
                state: done ? "muted" : idx === sIdx ? "active" : sIdx >= 0 && idx < sIdx ? "muted" : tIdx >= 0 ? "muted" : "default",
            }));
            const tItems = [...t].map((ch, idx) => ({
                value: ch,
                state: done
                    ? ch === String.fromCharCode(xorResult)
                        ? "found"
                        : "muted"
                    : idx === tIdx
                      ? "active"
                      : tIdx >= 0 && idx < tIdx
                        ? "muted"
                        : "default",
            }));
            const views = [];
            if (sItems.length > 0) {
                views.push({
                    type: "array",
                    label: `s  (length = ${s.length})`,
                    items: sItems,
                    pointers: sIdx >= 0 ? [{ index: sIdx, name: "ch", position: "top", color: "#d9a04e" }] : [],
                });
            } else {
                views.push({
                    type: "kv",
                    label: "s  (length = 0)",
                    items: [{ label: "s", value: "(empty string)" }],
                });
            }
            views.push({
                type: "array",
                label: `t  (length = ${t.length})`,
                items: tItems,
                pointers: tIdx >= 0 ? [{ index: tIdx, name: "ch", position: "top", color: "#4db8ac" }] : [],
            });
            const kvItems = [
                { label: "xorResult (dec)", value: String(xorResult), accent: done },
                { label: "xorResult (bin)", value: toBinary8(xorResult), accent: done },
                { label: "as char", value: formatChar(xorResult), accent: done },
            ];
            if (noteChar !== null) {
                kvItems.push({ label: "current ch", value: `${formatChar(noteChar.charCodeAt(0))} [${toBinary8(noteChar.charCodeAt(0))}]` });
            }
            views.push({
                type: "kv",
                label: "XOR Accumulator",
                items: kvItems,
            });
            return views;
        };

        steps.push({
            title: "Initialize `xorResult = 0`",
            note: "Ready to XOR every character of `s`, then every character of `t`.",
            vars: { xorResult: 0, binary: toBinary8(0), phase: "init" },
            views: makeViews(-1, -1, false),
        });

        for (let i = 0; i < s.length; i += 1) {
            const ch = s[i];
            const prev = xorResult;
            const code = ch.charCodeAt(0);
            xorResult ^= code;
            steps.push({
                title: `Pass 1 (s): xorResult ^= '${ch}'`,
                note: `${prev} (${toBinary8(prev)}) ^ ${code} (${toBinary8(code)}) = ${xorResult} (${toBinary8(xorResult)}).`,
                vars: { phase: "s", i, ch: `'${ch}'`, xorResult },
                views: makeViews(i, -1, false, ch),
            });
        }

        for (let j = 0; j < t.length; j += 1) {
            const ch = t[j];
            const prev = xorResult;
            const code = ch.charCodeAt(0);
            xorResult ^= code;
            steps.push({
                title: `Pass 2 (t): xorResult ^= '${ch}'`,
                note: `${prev} (${toBinary8(prev)}) ^ ${code} (${toBinary8(code)}) = ${xorResult} (${toBinary8(xorResult)}).`,
                vars: { phase: "t", j, ch: `'${ch}'`, xorResult },
                views: makeViews(-1, j, false, ch),
            });
        }

        const resultChar = String.fromCharCode(xorResult);
        steps.push({
            title: `Return '${resultChar}'`,
            note: `All pairs from s and t cancelled out. Remaining xorResult = ${xorResult} maps to '${resultChar}'.`,
            vars: { xorResult, result: `'${resultChar}'` },
            views: makeViews(-1, -1, true),
        });

        Object.assign(steps[steps.length - 1], { result: resultChar, computationComplete: true });
        return steps;
    },
};
