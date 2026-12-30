/**
 * Interactive universal obsidian atelier visualization for LeetCode #371: Sum of Two Integers.
 * Grounded strictly in `0/371. Sum of Two Integers.md`:
 *   - unsigned int carry = 0;
 *   - while (b) { carry = a & b; a = a ^ b; b = carry << 1; }
 *   - return a;
 */

function toSigned32(n) {
    return n | 0;
}

function chooseBitWidth(a, b) {
    const s = toSigned32(a + b);
    if (a >= 0 && b >= 0 && s >= 0 && a <= 127 && b <= 127 && s <= 127) {
        return 8;
    }
    return 32;
}

function bitsOf(val, width) {
    const u = val >>> 0;
    const raw = u.toString(2).padStart(32, "0");
    return width === 8 ? raw.slice(24) : raw;
}

function bitRow(val, width) {
    const b = bitsOf(val, width);
    if (width === 8) {
        return b.split("");
    }
    // Group 32 bits into 8 clean 4-bit nibbles
    const groups = [];
    for (let i = 0; i < 32; i += 4) {
        groups.push(b.slice(i, i + 4));
    }
    return groups;
}

function headersFor(width) {
    if (width === 8) {
        return ["b7", "b6", "b5", "b4", "b3", "b2", "b1", "b0"];
    }
    return ["31..28", "27..24", "23..20", "19..16", "15..12", "11..8", "7..4", "3..0"];
}

function stateRowFromBits(val, width, onState) {
    const row = bitRow(val, width);
    return row.map((cell) => (/1/.test(cell) ? onState : "muted"));
}

function buildStep({ title, note, a, b, carry, nextA, nextB, width, iter, status }) {
    const colHeaders = headersFor(width);
    const rows = [
        bitRow(a, width),
        bitRow(b, width),
    ];
    const rowHeaders = ["a", "b"];
    const states = [
        stateRowFromBits(a, width, status === "done" ? "found" : "active"),
        stateRowFromBits(b, width, "highlight"),
    ];

    if (carry !== null) {
        rows.push(bitRow(carry, width));
        rowHeaders.push("carry (a & b)");
        states.push(stateRowFromBits(carry, width, "removed"));

        rows.push(bitRow(nextA, width));
        rowHeaders.push("a ^ b");
        states.push(stateRowFromBits(nextA, width, "found"));

        rows.push(bitRow(nextB, width));
        rowHeaders.push("carry << 1");
        states.push(stateRowFromBits(nextB, width, "highlight"));
    }

    return {
        title,
        note,
        vars: {
            iteration: iter,
            a: toSigned32(a),
            b: toSigned32(b),
            carry: carry === null ? "-" : (carry >>> 0),
        },
        views: [
            {
                type: "kv",
                label: "32-bit Register State",
                items: [
                    { label: "a (partial sum)", value: String(toSigned32(a)), accent: status === "done" },
                    { label: "b (pending carry)", value: String(toSigned32(b)), accent: b !== 0 && status !== "done" },
                    { label: "carry (unsigned)", value: carry === null ? "0" : String(carry >>> 0) },
                    { label: "Status", value: status === "done" ? `Return ${toSigned32(a)}` : `Iteration ${iter}` },
                ],
            },
            {
                type: "grid",
                label: width === 8 ? "Low 8 Bits (two's complement)" : "Full 32-bit Nibbles (two's complement)",
                colHeaders,
                rowHeaders,
                rows,
                states,
            },
        ],
    };
}

export default {
    id: 371,
    title: "371. Sum of Two Integers — Bitwise Half-Adder",
    subtitle:
        "Computes `a + b` via `carry = a & b`, `a = a ^ b`, and `b = carry << 1` until `b == 0`.",
    presets: [
        { name: "Example 1 (1 + 2)", input: { a: 1, b: 2 } },
        { name: "Example 2 (2 + 3)", input: { a: 2, b: 3 } },
        { name: "Multi-Carry (15 + 17)", input: { a: 15, b: 17 } },
        { name: "Negative (-2 + 3)", input: { a: -2, b: 3 } },
    ],
    fields: [
        { key: "a", label: "a (signed 32-bit int)", type: "number", min: -1000, max: 1000, placeholder: "2" },
        { key: "b", label: "b (signed 32-bit int)", type: "number", min: -1000, max: 1000, placeholder: "3" },
    ],
    code: [
        "int getSum(int a, int b) {",
        "    unsigned int carry = 0;",
        "",
        "    while (b) {",
        "        carry = a & b;",
        "        a = a ^ b;",
        "        b = carry << 1;",
        "    }",
        "",
        "    return a;",
        "}",
    ],
    randomInput() {
        const a = Math.floor(Math.random() * 61) - 20;
        const b = Math.floor(Math.random() * 61) - 20;
        return { a, b };
    },
    trace(input) {
        let a = Number(input?.a);
        let b = Number(input?.b);
        if (!Number.isInteger(a) || !Number.isInteger(b)) {
            throw new Error("a and b must be integers.");
        }
        a = toSigned32(a);
        b = toSigned32(b);
        const width = chooseBitWidth(a, b);
        const steps = [];

        steps.push(
            buildStep({
                title: `Initialize a = ${a}, b = ${b}`,
                note: "Separate sum without carry (`a ^ b`) from carry bits (`(a & b) << 1`) until `b == 0`.",
                a, b, carry: null, nextA: null, nextB: null, width, iter: 0, status: "init",
            })
        );

        let iter = 0;
        while (b !== 0 && iter < 35) {
            iter += 1;
            const carry = (a & b) >>> 0;
            const nextA = toSigned32(a ^ b);
            const nextB = toSigned32(carry << 1);

            steps.push(
                buildStep({
                    title: `Round ${iter}: a = ${a} ^ ${b} = ${nextA}, b = ${nextB}`,
                    note: `carry = a & b = ${carry >>> 0} shifted left by 1 produces next carry b = ${nextB}.`,
                    a, b, carry, nextA, nextB, width, iter, status: "loop",
                })
            );

            a = nextA;
            b = nextB;
        }

        steps.push(
            buildStep({
                title: `b == 0: return ${a}`,
                note: `All carries have resolved; final sum stored in a is ${a}.`,
                a, b: 0, carry: 0, nextA: a, nextB: 0, width, iter, status: "done",
            })
        );

        Object.assign(steps[steps.length - 1], { result: a, computationComplete: true });
        return steps;
    },
};
