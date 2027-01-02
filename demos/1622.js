import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1622. Fancy Sequence";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1622 Fancy sequence" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

const mod = 1000000007n;
function inverse(a) {
    let r = 1n;
    for (let x = mod - 2n; x; x >>= 1n) {
        if (x & 1n) r = r * a % mod;
        a = a * a % mod;
    }
    return r;
}

function trace({ ops }) {
    const show = playback(), seq = [], result = [];
    let mul = 1n, inc = 0n, index = -1, call = "";
    const read = v => Number((v * mul + inc) % mod);
    function build() {
        const start = index >= 0 && index < seq.length ? Math.max(0, index - 5) : Math.max(0, seq.length - 6);
        const part = seq.slice(start, start + 6);
        const tones = part.map((_, i) => start + i === index ? "brass" : "teal");
        return [
            ["Call", [call], ["indigo"]],
            ["Scale", [String(mul)]], ["Offset", [String(inc)]],
            ["Index", part.map((_, i) => start + i), tones],
            ["Stored", part.map(String), tones],
            ["Current", part.map(read), tones],
            [result.length > 8 ? "Last 8" : "Returns", result.slice(-8).map(v => v ?? "null")]
        ];
    }
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        call = raw.trim();
        const match = /^(append|addAll|multAll|getIndex)\(\s*(\d+)\s*\)$/.exec(call);
        if (!match) throw Error("Use append(v), addAll(i), multAll(m) or getIndex(j).");
        const op = match[1], v = BigInt(match[2]);
        let output = null, note;
        index = -1;
        if (op === "append") {
            index = seq.length;
            seq.push((mod + v - inc) % mod * inverse(mul) % mod);
            note = "Undo the offset and scale before storing.";
        } else if (op === "addAll") {
            inc = (inc + v) % mod;
            note = "Increase the shared offset.";
        } else if (op === "multAll") {
            mul = mul * v % mod;
            inc = inc * v % mod;
            note = "Multiply both scale and offset.";
        } else {
            index = Number(v);
            output = index >= seq.length ? -1 : read(seq[index]);
            note = output === -1 ? "Index outside the sequence." : "Apply scale and offset to get " + output + ".";
        }
        result.push(output);
        show(op.toUpperCase(), note, build);
    }
    return show("COMPLETE", result.length + " operations processed.", build, result);
}

export default {
    id: 1622, title, stageOnly: true,
    subtitle: "Store each append after reversing the current scale and offset. Apply both on lookup modulo 1,000,000,007.",
    fields: [
        {"key":"ops","type":"text","label":"Commands separated by semicolons","placeholder":"append(2); addAll(3); append(7); multAll(2); getIndex(0); addAll(3); append(10); multAll(2); getIndex(0); getIndex(1); getIndex(2)"}
    ],
    presets: [
        {"name":"Mixed updates","input":{"ops":"append(2); addAll(3); append(7); multAll(2); getIndex(0); addAll(3); append(10); multAll(2); getIndex(0); getIndex(1); getIndex(2)"}},
        {"name":"Missing index","input":{"ops":"getIndex(0); append(4); getIndex(1)"}},
        {"name":"Modular wrap","input":{"ops":"append(100); multAll(100); multAll(100); multAll(100); multAll(100); append(7); getIndex(0); getIndex(1)"}}
    ],
    randomInput() {
        const value = () => 1 + roll(100);
        return { ops: ["append(" + value() + ")", "multAll(" + value() + ")", "addAll(" + value() + ")",
            "append(" + value() + ")", "getIndex(0)", "getIndex(1)", "getIndex(2)"].join("; ") };
    },
    code: `class Fancy {
    int mod = 1e9 + 7;

    long long pow(long long a, int x)
    {
        long long r = 1;

        while (x)
        {
            if (x & 1)
                r = r * a % mod;

            a = a * a % mod;
            x >>= 1;
        }

        return r;
    }

    long long inv(long long a)
    {
        return pow(a, mod - 2);
    }

    vector<long long> seq;
    long long inc;
    long long mul;

public:
    Fancy() {
        inc = 0;
        mul = 1;
    }

    void append(int val) {
        seq.push_back((mod + val - inc) % mod * inv(mul) % mod);
    }

    void addAll(int i) {
        inc = (inc + i) % mod;
    }

    void multAll(int m) {
        mul = mul * m % mod;
        inc = inc * m % mod;
    }

    int getIndex(int idx) {
        return idx >= seq.size() ? - 1: (seq[idx] * mul + inc) % mod;
    }
};`.split("\n"),
    trace
};
