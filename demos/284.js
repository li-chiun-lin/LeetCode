/**
 * Interactive visualization for LeetCode #284: Peeking Iterator.
 * Grounded strictly in `0/284. Peeking Iterator.md`:
 *   - static const int EMPTY = INT_MIN;
 *   - int buffered;
 *   - Constructor eagerly loads the first element from Iterator::next()
 *   - peek() returns buffered without advancing
 *   - next() saves buffered -> result, refills buffered (or sets EMPTY), returns result
 *   - hasNext() returns buffered != EMPTY
 */

const INT_MIN_VAL = -2147483648;
const VALID_OPS = new Set(["peek", "next", "hasnext"]);

function parseOps(raw) {
    const tokens = String(raw ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
    if (tokens.length === 0) {
        throw new Error("ops must contain at least one operation (peek, next, or hasNext).");
    }
    if (tokens.length > 40) {
        throw new Error("Please enter at most 40 operations for clear playback.");
    }
    return tokens.map((tok) => {
        const lower = tok.toLowerCase();
        if (!VALID_OPS.has(lower)) {
            throw new Error(`Unknown operation "${tok}". Use peek, next, or hasNext.`);
        }
        return lower === "hasnext" ? "hasNext" : lower;
    });
}

function formatBuffered(val) {
    return val === INT_MIN_VAL ? "EMPTY (INT_MIN)" : String(val);
}

function buildStreamArray(nums, consumedCount, bufferedIdx, baseHasNext, nextIdx, lastReturnedIdx) {
    const items = nums.map((value, idx) => {
        let state = "default";
        if (idx === lastReturnedIdx) state = "found";
        else if (idx === bufferedIdx) state = "active";
        else if (idx < consumedCount) state = "muted";
        return { value, state };
    });

    const pointers = [];
    if (bufferedIdx !== null && bufferedIdx >= 0 && bufferedIdx < nums.length) {
        pointers.push({ index: bufferedIdx, name: "buffered", color: "var(--accent)", position: "top" });
    }
    if (baseHasNext && nextIdx >= 0 && nextIdx < nums.length) {
        pointers.push({ index: nextIdx, name: "Iterator", color: "var(--medium)", position: "bottom" });
    }
    return { items, pointers };
}

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export default {
    id: 284,
    title: "284. Peeking Iterator",
    subtitle:
        "Wraps an underlying `Iterator<int>` with a one-element lookahead slot (`buffered`) and `EMPTY = INT_MIN` sentinel so `peek()`, `next()`, and `hasNext()` all run in $O(1)$.",
    presets: [
        {
            name: "Example 1",
            input: { nums: [1, 2, 3], ops: "next, peek, next, next, hasNext" },
        },
        {
            name: "Repeated Peeks",
            input: { nums: [10, 20, 30], ops: "peek, peek, hasNext, next, peek, next, next, hasNext" },
        },
        {
            name: "Single Element",
            input: { nums: [42], ops: "hasNext, peek, next, hasNext" },
        },
        {
            name: "Empty Stream",
            input: { nums: [], ops: "hasNext" },
        },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers, != INT_MIN)",
            type: "array",
            placeholder: "1, 2, 3",
        },
        {
            key: "ops",
            label: "ops (comma-separated: peek, next, hasNext)",
            type: "text",
            placeholder: "next, peek, next, next, hasNext",
        },
    ],
    code: [
        "class PeekingIterator : public Iterator {",
        "    static const int EMPTY = INT_MIN;",
        "    int buffered;",
        "public:",
        "    PeekingIterator(const vector<int>& nums) : Iterator(nums) {",
        "        buffered = EMPTY;",
        "        if (Iterator::hasNext())",
        "            buffered = Iterator::next();",
        "    }",
        "    int peek() {",
        "        return buffered;",
        "    }",
        "    int next() {",
        "        int result = buffered;",
        "        buffered = EMPTY;",
        "        if (Iterator::hasNext())",
        "            buffered = Iterator::next();",
        "        return result;",
        "    }",
        "    bool hasNext() const {",
        "        return buffered != EMPTY;",
        "    }",
        "};",
    ],
    randomInput() {
        const len = Math.random() < 0.12 ? 0 : randInt(2, 6);
        const nums = Array.from({ length: len }, () => randInt(-40, 99));
        let remaining = len;
        const ops = [];
        const maxOps = randInt(4, Math.max(4, len + 4));
        while (ops.length < maxOps) {
            if (remaining === 0) {
                ops.push("hasNext");
                break;
            }
            const roll = Math.random();
            if (roll < 0.36) {
                ops.push("peek");
            } else if (roll < 0.56) {
                ops.push("hasNext");
            } else {
                ops.push("next");
                remaining -= 1;
            }
        }
        return { nums, ops: ops.join(", ") };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums)) {
            throw new Error("nums must be an array of integers.");
        }
        if (nums.length > 20) {
            throw new Error("Please enter at most 20 elements in nums.");
        }
        if (!nums.every((x) => Number.isInteger(x) && x !== INT_MIN_VAL)) {
            throw new Error("All elements in nums must be integers and cannot equal INT_MIN (-2147483648).");
        }
        const ops = parseOps(input?.ops);

        const steps = [];
        let baseIdx = 0;
        let buffered = INT_MIN_VAL;
        let bufferedIdx = null;
        let consumedCount = 0;
        const outputs = [];

        // Constructor step
        if (baseIdx < nums.length) {
            buffered = nums[baseIdx];
            bufferedIdx = baseIdx;
            baseIdx += 1;
        }

        const pushStep = (title, note, lastOp, lastReturn, lastReturnedIdx = null) => {
            const baseHasNext = baseIdx < nums.length;
            const stream = buildStreamArray(nums, consumedCount, bufferedIdx, baseHasNext, baseIdx, lastReturnedIdx);
            const views = [
                {
                    type: "kv",
                    label: "PeekingIterator State",
                    items: [
                        { label: "operation", value: lastOp, accent: true },
                        { label: "buffered", value: formatBuffered(buffered), accent: buffered !== INT_MIN_VAL },
                        { label: "Iterator::hasNext()", value: String(baseHasNext) },
                        { label: "return value", value: lastReturn, accent: lastReturn !== "—" },
                    ],
                },
            ];

            if (nums.length > 0) {
                views.push({
                    type: "array",
                    label: "Underlying Stream (nums)",
                    items: stream.items,
                    pointers: stream.pointers,
                });
            } else {
                views.push({
                    type: "kv",
                    label: "Underlying Stream (nums)",
                    items: [{ label: "stream", value: "[] (empty)" }],
                });
            }

            views.push({
                type: "queue",
                label: "Call Output History",
                frontLabel: "First",
                backLabel: "Latest",
                emptyText: "No method calls yet",
                items: outputs.map((entry, idx) => ({
                    value: String(entry.value),
                    tag: entry.op,
                    state: idx === outputs.length - 1 ? "found" : "default",
                })),
            });

            steps.push({
                title,
                note,
                vars: {
                    buffered: buffered === INT_MIN_VAL ? "EMPTY" : buffered,
                    "Iterator::hasNext": baseHasNext,
                    cursor: baseIdx,
                },
                views,
            });
        };

        pushStep(
            "Construct PeekingIterator",
            nums.length > 0
                ? `Pre-fetched \`nums[0] = ${buffered}\` into \`buffered\` so \`peek()\` and \`hasNext()\` are immediately ready in $O(1)$.`
                : `Underlying iterator is empty, so \`buffered\` remains \`EMPTY (INT_MIN)\`.`,
            "constructor",
            "—"
        );

        for (let i = 0; i < ops.length; i += 1) {
            const op = ops[i];
            if (op === "peek") {
                if (buffered === INT_MIN_VAL) {
                    throw new Error(`Invalid operation #${i + 1} (peek): iterator is already exhausted.`);
                }
                const ret = buffered;
                outputs.push({ op: "peek()", value: ret });
                pushStep(
                    `peek() → ${ret}`,
                    `Returns \`buffered = ${ret}\` directly without advancing \`Iterator\` or changing \`buffered\`.`,
                    "peek()",
                    String(ret)
                );
            } else if (op === "hasNext") {
                const ret = buffered !== INT_MIN_VAL;
                outputs.push({ op: "hasNext()", value: ret });
                pushStep(
                    `hasNext() → ${ret}`,
                    ret
                        ? `\`buffered != EMPTY\` (${buffered} is waiting), so return \`true\`.`
                        : `\`buffered == EMPTY\`, so no elements remain; return \`false\`.`,
                    "hasNext()",
                    String(ret)
                );
            } else {
                // next()
                if (buffered === INT_MIN_VAL) {
                    throw new Error(`Invalid operation #${i + 1} (next): iterator is already exhausted.`);
                }
                const result = buffered;
                const returnedIdx = bufferedIdx;
                consumedCount += 1;

                buffered = INT_MIN_VAL;
                bufferedIdx = null;
                let refillNote = "Underlying iterator is exhausted, so `buffered` stays `EMPTY`.";
                if (baseIdx < nums.length) {
                    buffered = nums[baseIdx];
                    bufferedIdx = baseIdx;
                    baseIdx += 1;
                    refillNote = `Refilled \`buffered = nums[${bufferedIdx}] = ${buffered}\` from \`Iterator::next()\`.`;
                }

                outputs.push({ op: "next()", value: result });
                pushStep(
                    `next() → ${result}`,
                    `Saved \`result = ${result}\`, reset \`buffered = EMPTY\`. ${refillNote}`,
                    "next()",
                    String(result),
                    returnedIdx
                );
            }
        }

        Object.assign(steps[steps.length - 1], { result: outputs.map((entry) => entry.value), computationComplete: true });
        return steps;
    },
};
