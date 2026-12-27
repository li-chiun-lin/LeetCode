/**
 * Problem-aware random valid input generators for LeetCode #1-#100
 * with a trace-verified retry loop so clicking Random never triggers an error.
 */

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
}

function pick(arr) {
    return arr[randInt(0, arr.length - 1)];
}

function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = randInt(0, i);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

function randInts(len, lo, hi) {
    return Array.from({ length: len }, () => randInt(lo, hi));
}

function randUniqueInts(len, lo, hi) {
    const pool = [];
    for (let v = lo; v <= hi; v += 1) pool.push(v);
    return shuffle(pool).slice(0, Math.min(len, pool.length));
}

function randSortedInts(len, lo, hi, allowDup = true) {
    if (!allowDup) return randUniqueInts(len, lo, hi).sort((a, b) => a - b);
    return randInts(len, lo, hi).sort((a, b) => a - b);
}

function randStr(len, alphabet = "abcdefghijklmnopqrstuvwxyz") {
    let out = "";
    for (let i = 0; i < len; i += 1) out += alphabet[randInt(0, alphabet.length - 1)];
    return out;
}

function formatMatrix(rows, rowSep = "; ", colSep = ",") {
    return rows.map((r) => r.join(colSep)).join(rowSep);
}

function toRoman(num) {
    const table = [
        [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
        [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
        [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
    ];
    let n = num;
    let out = "";
    for (const [val, sym] of table) {
        while (n >= val) {
            out += sym;
            n -= val;
        }
    }
    return out;
}

function buildValidSudoku(injectInvalid = false) {
    const base = Array.from({ length: 9 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => ((r * 3 + Math.floor(r / 3) + c) % 9) + 1)
    );
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    let grid = base.map((row) => row.map((v) => String(digits[v - 1])));

    // Shuffle rows inside each 3-row band and cols inside each 3-col band
    for (let b = 0; b < 3; b += 1) {
        const rs = shuffle([0, 1, 2]).map((x) => b * 3 + x);
        const cs = shuffle([0, 1, 2]).map((x) => b * 3 + x);
        const rowCopy = grid.slice();
        rs.forEach((src, i) => { grid[b * 3 + i] = rowCopy[src].slice(); });
        grid = grid.map((row) => {
            const cCopy = row.slice();
            cs.forEach((src, i) => { row[b * 3 + i] = cCopy[src]; });
            return row;
        });
    }

    // Punch holes so Sudoku Solver finishes quickly & stays interesting
    const blanks = injectInvalid ? randInt(32, 44) : randInt(24, 34);
    const positions = shuffle(Array.from({ length: 81 }, (_, k) => k));
    for (let k = 0; k < blanks; k += 1) {
        const idx = positions[k];
        grid[Math.floor(idx / 9)][idx % 9] = ".";
    }

    if (injectInvalid) {
        for (let r = 0; r < 9; r += 1) {
            const filled = [];
            for (let c = 0; c < 9; c += 1) {
                if (grid[r][c] !== ".") filled.push(c);
            }
            if (filled.length >= 2) {
                grid[r][filled[1]] = grid[r][filled[0]];
                break;
            }
        }
    }
    return grid.map((row) => row.join("")).join(";");
}

function serializeLevelOrder(arr) {
    const out = arr.slice();
    while (out.length > 1 && out[out.length - 1] === "null") out.pop();
    return out.join(",");
}

function buildRandomTree(nodeCount, mode = "any") {
    const count = Math.max(1, nodeCount);
    const slots = ["root"];
    const queue = [0];
    let placed = 1;
    while (placed < count && queue.length > 0) {
        const idx = queue.shift();
        const leftIdx = idx * 2 + 1;
        const rightIdx = idx * 2 + 2;
        if (leftIdx >= 15) continue;
        const goLeft = placed < count && (Math.random() < 0.72 || rightIdx >= 15);
        if (goLeft) {
            while (slots.length <= leftIdx) slots.push(null);
            slots[leftIdx] = "n";
            queue.push(leftIdx);
            placed += 1;
        }
        const goRight = placed < count && (Math.random() < 0.72 || !goLeft);
        if (goRight && rightIdx < 15) {
            while (slots.length <= rightIdx) slots.push(null);
            slots[rightIdx] = "n";
            queue.push(rightIdx);
            placed += 1;
        }
    }

    // Collect inorder indices of real nodes
    const inorder = [];
    function walk(idx) {
        if (idx >= slots.length || slots[idx] === null) return;
        walk(idx * 2 + 1);
        inorder.push(idx);
        walk(idx * 2 + 2);
    }
    walk(0);

    if (mode === "bst_valid" || mode === "bst_invalid" || mode === "bst_swapped_two") {
        const vals = randUniqueInts(inorder.length, 1, Math.max(15, inorder.length * 3)).sort((a, b) => a - b);
        if (mode === "bst_swapped_two" && vals.length >= 2) {
            const a = randInt(0, vals.length - 1);
            let b = randInt(0, vals.length - 2);
            if (b >= a) b += 1;
            [vals[a], vals[b]] = [vals[b], vals[a]];
        } else if (mode === "bst_invalid" && vals.length >= 3) {
            if (Math.random() < 0.5) {
                const a = randInt(0, vals.length - 2);
                vals[a + 1] = vals[a]; // duplicate key violates strict BST
            } else {
                const a = randInt(0, vals.length - 1);
                let b = randInt(0, vals.length - 2);
                if (b >= a) b += 1;
                [vals[a], vals[b]] = [vals[b], vals[a]];
            }
        }
        inorder.forEach((slotIdx, k) => { slots[slotIdx] = String(vals[k]); });
    } else {
        for (let i = 0; i < slots.length; i += 1) {
            if (slots[i] !== null) slots[i] = String(randInt(1, 9));
        }
    }

    // Level-order compact representation (only emit children of non-null parents)
    const compact = [];
    const bfs = [0];
    while (bfs.length > 0) {
        const idx = bfs.shift();
        if (idx >= slots.length || slots[idx] === null) {
            compact.push("null");
            continue;
        }
        compact.push(slots[idx]);
        const li = idx * 2 + 1;
        const ri = idx * 2 + 2;
        if (li < slots.length || ri < slots.length) {
            bfs.push(li);
            bfs.push(ri);
        }
    }
    return serializeLevelOrder(compact);
}

function buildValidBstTrap() {
    const rootVal = randInt(5, 9);
    const leftVal = randInt(1, rootVal - 1);
    const rightVal = randInt(rootVal + 2, rootVal + 5);
    const badRightLeft = Math.random() < 0.5 ? rootVal : randInt(1, rootVal - 1);
    const goodRightRight = randInt(rightVal + 1, rightVal + 4);
    return `${rootVal},${leftVal},${rightVal},null,null,${badRightLeft},${goodRightRight}`;
}

function buildBalancedParens(pairs) {
    const arr = [];
    function gen(open, close, cur) {
        if (cur.length === pairs * 2) {
            arr.push(cur);
            return;
        }
        if (open < pairs) gen(open + 1, close, `${cur}(`);
        if (close < open) gen(open, close + 1, `${cur})`);
    }
    gen(0, 0, "");
    return pick(arr);
}

function buildBalancedMixed(pairs) {
    const openers = ["(", "[", "{"];
    const closers = { "(": ")", "[": "]", "{": "}" };
    const stack = [];
    let out = "";
    let opened = 0;
    while (opened < pairs || stack.length > 0) {
        if (opened < pairs && (stack.length === 0 || Math.random() < 0.55)) {
            const ch = pick(openers);
            out += ch;
            stack.push(ch);
            opened += 1;
        } else {
            out += closers[stack.pop()];
        }
    }
    return out;
}

const PROBLEM_GENERATORS = {
    1() {
        const len = randInt(4, 7);
        const nums = randUniqueInts(len, -5, 18);
        let target;
        if (Math.random() < 0.78) {
            const a = randInt(0, len - 1);
            let b = randInt(0, len - 2);
            if (b >= a) b += 1;
            target = nums[a] + nums[b];
        } else {
            target = randInt(25, 36);
        }
        return { nums, target };
    },
    2() {
        const len1 = randInt(2, 5);
        const len2 = randInt(2, 5);
        const l1 = randInts(len1, 0, 9);
        const l2 = randInts(len2, 0, 9);
        if (l1[len1 - 1] === 0) l1[len1 - 1] = randInt(1, 9);
        if (l2[len2 - 1] === 0) l2[len2 - 1] = randInt(1, 9);
        return { l1, l2 };
    },
    3() {
        return { s: randStr(randInt(5, 10), "abcdef") };
    },
    4() {
        const len1 = randInt(2, 5);
        const len2 = randInt(2, 6);
        const pool = randUniqueInts(len1 + len2, -6, 20);
        const nums1 = pool.slice(0, len1).sort((a, b) => a - b);
        const nums2 = pool.slice(len1).sort((a, b) => a - b);
        return Math.random() < 0.35 ? { nums1: nums2, nums2: nums1 } : { nums1, nums2 };
    },
    5() {
        const palLen = randInt(2, 5);
        const half = randStr(palLen >> 1, "abcd");
        const mid = palLen % 2 ? randStr(1, "abcd") : "";
        const pal = half + mid + [...half].reverse().join("");
        const pre = randStr(randInt(0, 2), "abcd");
        const suf = randStr(randInt(0, 2), "abcd");
        return { s: (pre + pal + suf).slice(0, 10) };
    },
    6() {
        const words = ["ALGORITHMS", "CONVERSION", "PARCHMENT", "ASTROLABLE", "LABYRINTH", "OBSERVATORY", "ZIGZAGPATH", "BRASSCOMPASS"];
        return { s: pick(words).slice(0, randInt(8, 12)), numRows: randInt(2, 4) };
    },
    7() {
        const sign = Math.random() < 0.45 ? -1 : 1;
        return { x: sign * (Math.random() < 0.15 ? randInt(100000000, 1999999999) : randInt(120, 98765)) };
    },
    8() {
        const prefix = pick(["   ", "  +", "  -", "", "00"]);
        const digits = String(randInt(1, 9999));
        const suffix = pick(["", " words", "abc", ".5", " +9"]);
        return { s: `${prefix}${digits}${suffix}` };
    },
    9() {
        if (Math.random() < 0.5) {
            const half = String(randInt(1, 99));
            const mid = Math.random() < 0.5 ? String(randInt(0, 9)) : "";
            return { x: Number(half + mid + [...half].reverse().join("")) };
        }
        return { x: (Math.random() < 0.35 ? -1 : 1) * randInt(10, 9999) };
    },
    10() {
        const s = randStr(randInt(2, 5), "ab");
        const pChoices = ["a*b*", ".*b", "a.*a", "ab*", "a.b", ".*c", "a*b.a*"];
        return { s, p: pick(pChoices) };
    },
    11() { return { height: randInts(randInt(5, 10), 1, 9) }; },
    12() { return { num: randInt(4, 3888) }; },
    13() { return { s: toRoman(randInt(4, 2499)) }; },
    14() {
        const pref = pick(["pre", "fl", "st", "co", ""]);
        const len = randInt(3, 5);
        return { strs: Array.from({ length: len }, () => pref + randStr(randInt(1, 4), "aeioulnrst")) };
    },
    15() {
        const nums = randInts(randInt(5, 8), -4, 4);
        if (Math.random() < 0.7) {
            const a = randInt(-3, 0);
            const b = randInt(0, 3);
            nums[0] = a; nums[1] = b; nums[2] = -(a + b);
        }
        return { nums: shuffle(nums) };
    },
    16() {
        return { nums: randInts(randInt(4, 7), -5, 6), target: randInt(-5, 8) };
    },
    17() {
        return { digits: randStr(randInt(2, 3), "23456789") };
    },
    18() {
        const nums = randInts(randInt(5, 7), -3, 3);
        return { nums, target: randInt(-3, 4) };
    },
    19() {
        const len = randInt(3, 7);
        return { list: randInts(len, 1, 9), n: randInt(1, len) };
    },
    20() {
        if (Math.random() < 0.6) return { s: buildBalancedMixed(randInt(2, 4)) };
        return { s: randStr(randInt(4, 6), "()[]{}") };
    },
    21() {
        return {
            list1: randSortedInts(randInt(2, 5), 1, 9, true),
            list2: randSortedInts(randInt(2, 5), 1, 9, true),
        };
    },
    22() { return { n: randInt(1, 3) }; },
    23() {
        const k = randInt(2, 4);
        const parts = Array.from({ length: k }, () => randSortedInts(randInt(1, 4), 1, 9, true).join(","));
        return { lists: parts.join(" | ") };
    },
    24() { return { list: randInts(randInt(3, 6), 1, 9) }; },
    25() {
        const len = randInt(4, 7);
        return { list: randInts(len, 1, 9), k: randInt(2, Math.min(3, len)) };
    },
    26() { return { nums: randSortedInts(randInt(5, 9), 0, 4, true) }; },
    27() {
        const len = randInt(5, 8);
        const nums = randInts(len, 1, 5);
        return { nums, val: pick(nums) };
    },
    28() {
        const needle = randStr(randInt(2, 4), "abc");
        const pre = randStr(randInt(1, 4), "abc");
        const suf = randStr(randInt(0, 3), "abc");
        return { haystack: Math.random() < 0.75 ? pre + needle + suf : randStr(randInt(6, 9), "abc"), needle };
    },
    29() {
        const divisor = pick([-1, 1]) * randInt(2, 9);
        const dividend = pick([-1, 1]) * randInt(10, 95);
        return { dividend, divisor };
    },
    30() {
        const wLen = randInt(2, 3);
        const wCount = randInt(2, 3);
        const words = Array.from({ length: wCount }, () => randStr(wLen, "ab"));
        const s = randStr(randInt(0, 2), "ab") + shuffle(words).join("") + randStr(randInt(0, 3), "ab");
        return { s, words };
    },
    31() { return { nums: randInts(randInt(3, 6), 1, 7) }; },
    32() { return { s: Math.random() < 0.45 ? buildBalancedParens(randInt(2, 4)) : randStr(randInt(5, 9), "()") }; },
    33() {
        const base = randUniqueInts(randInt(5, 8), 0, 15).sort((a, b) => a - b);
        const pivot = randInt(1, base.length - 1);
        const nums = base.slice(pivot).concat(base.slice(0, pivot));
        const target = Math.random() < 0.75 ? pick(nums) : randInt(0, 15);
        return { nums, target };
    },
    34() {
        const nums = randSortedInts(randInt(5, 9), 1, 6, true);
        const target = Math.random() < 0.75 ? pick(nums) : randInt(0, 8);
        return { nums, target };
    },
    35() {
        const nums = randUniqueInts(randInt(4, 7), 1, 15).sort((a, b) => a - b);
        return { nums, target: randInt(0, 16) };
    },
    36() { return { board: buildValidSudoku(Math.random() < 0.45) }; },
    37() { return { board: buildValidSudoku(false) }; },
    38() { return { n: randInt(2, 5) }; },
    39() {
        const candidates = randUniqueInts(randInt(3, 4), 2, 7).sort((a, b) => a - b);
        return { candidates, target: randInt(5, 9) };
    },
    40() {
        const candidates = randSortedInts(randInt(4, 6), 1, 5, true);
        return { candidates, target: randInt(5, 8) };
    },
    41() { return { nums: randInts(randInt(4, 7), -2, 6) }; },
    42() { return { height: randInts(randInt(7, 12), 0, 4) }; },
    43() { return { num1: String(randInt(11, 99)), num2: String(randInt(11, 99)) }; },
    44() {
        const s = randStr(randInt(3, 6), "abc");
        const p = pick(["a*c", "*b*", "a?c*", "??*", "*a", "ab*"]);
        return { s, p };
    },
    45() { return { nums: randInts(randInt(5, 7), 1, 4) }; },
    46() { return { nums: randUniqueInts(3, 1, 6) }; },
    47() {
        const a = randInt(1, 3);
        const b = a + randInt(1, 2);
        return { nums: shuffle([a, a, b]) };
    },
    48() {
        const n = randInt(3, 4);
        let k = 1;
        const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => k++));
        return { matrix: formatMatrix(rows, " / ", ",") };
    },
    49() {
        const seeds = ["eat", "tan", "bat", "arc", "dog", "tap"];
        const chosen = shuffle(seeds).slice(0, randInt(2, 3));
        const strs = [];
        for (const w of chosen) {
            const copies = randInt(1, 2);
            for (let c = 0; c < copies; c += 1) strs.push(shuffle([...w]).join(""));
        }
        return { strs: shuffle(strs) };
    },
    50() { return { x: pick([1.5, 2, 3, -2, 0.5]), n: pick([-5, -3, 3, 5, 6, 9, 10]) }; },
    51() { return { n: randInt(4, 5) }; },
    52() { return { n: randInt(4, 5) }; },
    53() { return { nums: randInts(randInt(6, 9), -5, 6) }; },
    54() {
        const r = randInt(2, 4);
        const c = randInt(2, 4);
        let k = 1;
        const rows = Array.from({ length: r }, () => Array.from({ length: c }, () => k++));
        return { matrix: formatMatrix(rows, "; ", ",") };
    },
    55() { return { nums: randInts(randInt(5, 7), 0, 3) }; },
    56() {
        const count = randInt(3, 5);
        const parts = [];
        for (let i = 0; i < count; i += 1) {
            const a = randInt(0, 12);
            parts.push(`${a},${a + randInt(1, 4)}`);
        }
        return { intervals: parts.join("; ") };
    },
    57() {
        const count = randInt(2, 4);
        const parts = [];
        let cur = randInt(0, 2);
        for (let i = 0; i < count; i += 1) {
            const end = cur + randInt(1, 3);
            parts.push(`${cur},${end}`);
            cur = end + randInt(2, 4);
        }
        const ns = randInt(0, cur - 2);
        return { intervals: parts.join("; "), newInterval: [ns, ns + randInt(1, 4)] };
    },
    58() {
        const pool = ["Hello", "World", "Atelier", "Brass", "Code", "Note", "Trace"];
        const words = Array.from({ length: randInt(2, 4) }, () => pick(pool));
        return { s: " ".repeat(randInt(0, 2)) + words.join(" ") + " ".repeat(randInt(0, 2)) };
    },
    59() { return { n: randInt(2, 4) }; },
    60() {
        const n = randInt(3, 4);
        const fact = n === 3 ? 6 : 24;
        return { n, k: randInt(1, fact) };
    },
    61() { return { list: randInts(randInt(3, 6), 1, 9), k: randInt(0, 8) }; },
    62() { return { m: randInt(2, 4), n: randInt(2, 5) }; },
    63() {
        const r = randInt(3, 4);
        const c = randInt(3, 4);
        const rows = Array.from({ length: r }, (_, ri) =>
            Array.from({ length: c }, (_, ci) => {
                if ((ri === 0 && ci === 0) || (ri === r - 1 && ci === c - 1)) return 0;
                return Math.random() < 0.25 ? 1 : 0;
            })
        );
        return { grid: formatMatrix(rows, ";", ",") };
    },
    64() {
        const r = randInt(2, 4);
        const c = randInt(2, 4);
        const rows = Array.from({ length: r }, () => randInts(c, 1, 9));
        return { grid: formatMatrix(rows, ";", ",") };
    },
    65() {
        const pool = ["2", "0089", "-0.1", "+3.14", "4.", "-.9", "2e10", "-90E3", "3e+7", "1a", "1e", "e3", "--6", "95a54e53"];
        return { s: pick(pool) };
    },
    66() {
        const len = randInt(2, 5);
        const digits = randInts(len, 0, 9);
        if (Math.random() < 0.4) digits[len - 1] = 9;
        if (digits[0] === 0) digits[0] = randInt(1, 9);
        return { digits };
    },
    67() {
        return { a: "1" + randStr(randInt(2, 5), "01"), b: "1" + randStr(randInt(1, 4), "01") };
    },
    68() {
        const pool = ["This", "is", "an", "example", "of", "code", "craft", "in", "atelier", "style"];
        const words = Array.from({ length: randInt(4, 6) }, () => pick(pool));
        const maxWord = Math.max(...words.map((w) => w.length));
        return { words: words.join(", "), maxWidth: Math.max(maxWord, randInt(10, 16)) };
    },
    69() { return { x: randInt(0, 64) }; },
    70() { return { n: randInt(2, 8) }; },
    71() {
        const segs = ["a", "b", "c", "docs", ".", "..", ""];
        return { path: "/" + Array.from({ length: randInt(4, 7) }, () => pick(segs)).join("/") };
    },
    72() { return { word1: randStr(randInt(3, 5), "abcde"), word2: randStr(randInt(3, 5), "abcde") }; },
    73() {
        const r = randInt(3, 4);
        const c = randInt(3, 4);
        const rows = Array.from({ length: r }, () => randInts(c, 1, 9));
        rows[randInt(0, r - 1)][randInt(0, c - 1)] = 0;
        if (Math.random() < 0.6) rows[randInt(0, r - 1)][randInt(0, c - 1)] = 0;
        return { matrix: formatMatrix(rows, "; ", ",") };
    },
    74() {
        const r = randInt(2, 4);
        const c = randInt(3, 4);
        const flat = randUniqueInts(r * c, 1, 45).sort((a, b) => a - b);
        const rows = Array.from({ length: r }, (_, ri) => flat.slice(ri * c, (ri + 1) * c));
        const target = Math.random() < 0.7 ? pick(flat) : randInt(1, 45);
        return { matrix: formatMatrix(rows, "; ", ","), target };
    },
    75() { return { nums: randInts(randInt(5, 8), 0, 2) }; },
    76() {
        const alpha = "ABCDE";
        const t = randStr(randInt(2, 3), "ABC");
        const s = randStr(randInt(6, 11), alpha);
        return { s, t };
    },
    77() {
        const n = randInt(3, 5);
        return { n, k: randInt(1, Math.min(3, n)) };
    },
    78() { return { nums: randUniqueInts(randInt(2, 3), 1, 5) }; },
    79() {
        const r = 3;
        const c = 4;
        const rows = Array.from({ length: r }, () => Array.from({ length: c }, () => pick(["A", "B", "C", "D", "E", "S", "F"])));
        const sr = randInt(0, r - 1);
        const sc = randInt(0, c - 1);
        const seen = new Set([`${sr},${sc}`]);
        let word = rows[sr][sc];
        let cr = sr;
        let cc = sc;
        const targetLen = randInt(3, 5);
        for (let step = 1; step < targetLen; step += 1) {
            const dirs = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]);
            const next = dirs.map(([dr, dc]) => [cr + dr, cc + dc])
                .find(([nr, nc]) => nr >= 0 && nr < r && nc >= 0 && nc < c && !seen.has(`${nr},${nc}`));
            if (!next) break;
            [cr, cc] = next;
            seen.add(`${cr},${cc}`);
            word += rows[cr][cc];
        }
        return { board: formatMatrix(rows.map((row) => [row.join("")]), "; ", ""), word };
    },
    80() { return { nums: randSortedInts(randInt(6, 10), 1, 4, true) }; },
    81() {
        const base = randSortedInts(randInt(6, 8), 0, 5, true);
        const pivot = randInt(1, base.length - 1);
        const nums = base.slice(pivot).concat(base.slice(0, pivot));
        return { nums, target: Math.random() < 0.7 ? pick(nums) : randInt(-1, 7) };
    },
    82() { return { head: randSortedInts(randInt(5, 8), 1, 4, true) }; },
    83() { return { head: randSortedInts(randInt(4, 7), 1, 4, true) }; },
    84() { return { heights: randInts(randInt(5, 9), 1, 6) }; },
    85() {
        const r = randInt(3, 4);
        const c = randInt(4, 5);
        const rows = Array.from({ length: r }, () => randStr(c, "011"));
        return { matrix: rows.join(";") };
    },
    86() { return { head: randInts(randInt(5, 8), 1, 7), x: randInt(2, 6) }; },
    87() {
        const s1 = randStr(randInt(3, 4), "abc");
        return { s1, s2: shuffle([...s1]).join("") };
    },
    88() {
        const m = randInt(2, 4);
        const n = randInt(2, 4);
        const a = randSortedInts(m, 1, 9, true);
        const b = randSortedInts(n, 1, 9, true);
        return { nums1: a.concat(Array(n).fill(0)), m, nums2: b, n };
    },
    89() { return { n: randInt(2, 3) }; },
    90() { return { nums: randSortedInts(3, 1, 3, true) }; },
    91() { return { s: randStr(randInt(2, 5), "1230") }; },
    92() {
        const len = randInt(4, 6);
        const left = randInt(1, len - 1);
        const right = randInt(left + 1, len);
        return { values: randInts(len, 1, 9), left, right };
    },
    93() {
        const octets = Array.from({ length: 4 }, () => String(randInt(0, 255)));
        return { s: octets.join("") };
    },
    94() { return { tree: buildRandomTree(randInt(4, 7), "any") }; },
    95() { return { n: randInt(2, 3) }; },
    96() { return { n: randInt(2, 4) }; },
    97() {
        const s1 = randStr(randInt(2, 3), "ab");
        const s2 = randStr(randInt(2, 3), "ab");
        let i = 0;
        let j = 0;
        let s3 = "";
        while (i < s1.length || j < s2.length) {
            if (i < s1.length && (j >= s2.length || Math.random() < 0.5)) s3 += s1[i++];
            else s3 += s2[j++];
        }
        return { s1, s2, s3 };
    },
    98() {
        if (Math.random() < 0.4) return { tree: buildValidBstTrap() };
        return { tree: buildRandomTree(randInt(5, 7), Math.random() < 0.5 ? "bst_valid" : "bst_invalid") };
    },
    99() { return { tree: buildRandomTree(randInt(4, 6), "bst_swapped_two") }; },
    100() {
        const t1 = buildRandomTree(randInt(3, 6), "any");
        const t2 = Math.random() < 0.5 ? t1 : buildRandomTree(randInt(3, 6), "any");
        return { p: t1, q: t2 };
    },
};

function genericFallback(fields) {
    const out = {};
    for (const f of fields || []) {
        const key = f.key ?? f.name;
        if (f.type === "number") {
            const lo = f.min !== undefined ? Number(f.min) : 1;
            const hi = f.max !== undefined ? Number(f.max) : Math.max(lo + 8, 9);
            out[key] = randInt(lo, hi);
        } else if (f.type === "array") {
            out[key] = randInts(randInt(4, 6), 1, 9);
        } else {
            out[key] = randStr(randInt(4, 7), "abcd");
        }
    }
    return out;
}

/**
 * Generate a random visualization example verified against approach.trace(candidate).
 * Returns `{ input, steps }` so callers can reuse the computed trace without double work.
 */
export function generateValidRandomInput({ demo, approach, fields = [], presets = [], lastInput = null }) {
    const lastSig = lastInput !== null ? JSON.stringify(lastInput) : null;
    const customFn =
        typeof approach?.randomInput === "function"
            ? approach.randomInput
            : typeof demo?.randomInput === "function"
              ? demo.randomInput
              : PROBLEM_GENERATORS[Number(demo?.id)];

    function tryTrace(candidate) {
        try {
            const res = approach.trace(structuredClone(candidate));
            return Array.isArray(res) && res.length > 0 ? res : null;
        } catch {
            return null;
        }
    }

    let firstValid = null;
    const maxAttempts = 24;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        let candidate;
        try {
            candidate = customFn ? customFn() : genericFallback(fields);
        } catch {
            continue;
        }
        const steps = tryTrace(candidate);
        if (!steps) continue;
        const sig = JSON.stringify(candidate);
        if (sig !== lastSig) return { input: candidate, steps };
        if (firstValid === null) firstValid = { input: candidate, steps };
    }

    if (firstValid !== null) return firstValid;

    if (Array.isArray(presets) && presets.length > 0) {
        const diffPresets = presets.filter((p) => JSON.stringify(p.input) !== lastSig);
        for (const p of shuffle(diffPresets.concat(presets))) {
            const candidate = structuredClone(p.input);
            const steps = tryTrace(candidate);
            if (steps) return { input: candidate, steps };
        }
    }

    const fallback = genericFallback(fields);
    const fbSteps = tryTrace(fallback);
    return { input: fallback, steps: fbSteps };
}
