import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "705. Design HashSet";
const roll = n => Math.floor(Math.random() * n);

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function draw({ svg, mid, width, pill }, { counts, bucket, chain, start, focus, reply }) {
    const pitch = Math.min(88, (width - 52) / 8);
    pill(mid, 94, 300, "Bucket index · chain length", "indigo");
    counts.forEach((count, i) => {
        pill(mid + (i % 8 - 3.5) * pitch, 138 + 40 * Math.floor(i / 8), pitch - 4,
            i + "·" + count, i === bucket ? "brass" : count ? "teal" : "neutral");
    });
    pill(mid, 224, 310, bucket < 0 ? "16 empty buckets" :
        "Bucket " + bucket + (chain.length ? " · from position " + start : " · empty"), "brass");
    const gap = Math.min(130, (width - 48) / Math.max(1, chain.length));
    chain.forEach((entry, i) => {
        const x = mid + (i - (chain.length - 1) / 2) * gap;
        if (i) drawArrowSegment(svg, [x - gap / 2 - 10, 272], [x - gap / 2 + 9, 272], TONES.indigo.fg);
        pill(x, 272, gap - 24, entry, i + start === focus ? "teal" : "neutral", 40);
    });
    pill(mid, 326, 250, reply, "indigo");
}

function trace({ ops }) {
    const buckets = Array.from({ length: 16 }, () => []), result = [];
    let bucket = -1, focus = -1, reply = "Awaiting operation";
    const show = playback(() => {
        const list = buckets[bucket] ?? [];
        const start = Math.max(0, focus - 3);
        return { counts: buckets.map(a => a.length), bucket, start, focus, reply,
            chain: list.slice(start, start + 4) };
    });
    show("CREATE", "Start with 16 empty chains.");
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^(add|contains|remove)\(\s*(\d+)\s*\)$/.exec(op);
        if (!match) throw Error("Check operation syntax.");
        const name = match[1], key = Number(match[2]);
        bucket = key % 16;
        const list = buckets[bucket];
        focus = -1;
        reply = key + " % 16 = " + bucket;
        show("HASH", "Scan from the front of bucket " + bucket + ".");
        for (let i = 0; i < list.length; ++i) {
            focus = i;
            const current = list[i];
            show("COMPARE", current + (current === key ? " matches " : " differs from ") + key);
            if (current === key) break;
            focus = -1;
        }
        let answer = null;
        if (name === "contains") answer = focus >= 0;
        if (name === "add" && focus < 0) {
            list.unshift(key);
            focus = 0;
        }
        if (name === "remove" && focus >= 0) {
            list.splice(focus, 1);
            focus = -1;
        }
        result.push(answer);
        reply = "Return " + answer;
        show(name, op.replace(/\s/g, "") + " → " + answer);
    }
    return show("COMPLETE", result.length + " operations processed.", result);
}

export default {
    id: 705, title, stageOnly: true,
    subtitle: "Use key % 16 to select a bucket, then scan its chain from the front.",
    fields: [
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"add(1); add(2); contains(1); contains(3); add(2); remove(2); contains(2)"}
    ],
    presets: [
        {"name":"Basic operations","input":{"ops":"add(1); add(2); contains(1); contains(3); add(2); remove(2); contains(2)"}},
        {"name":"Collision","input":{"ops":"add(3); add(19); contains(3); remove(3); contains(19)"}},
        {"name":"Missing key","input":{"ops":"remove(0); contains(0); add(0); contains(0)"}}
    ],
    randomInput() {
        const a = roll(16), b = a + 16;
        return { ops: `add(${a}); add(${b}); contains(${a}); remove(${a}); contains(${b})` };
    },
    code: `class MyHashSet {
    vector<list<int>> hs;
    int size;
public:
    /** Initialize your data structure here. */
    MyHashSet() {
        size = 16;
        hs.resize(size);
    }
\x20\x20\x20\x20
    void add(int key) {
        if (! contains(key))
            hs[key % size].push_front(key);
    }
\x20\x20\x20\x20
    void remove(int key) {
        if (contains(key))
            hs[key % size].remove(key);
    }
\x20\x20\x20\x20
    /** Returns true if this set contains the specified element */
    bool contains(int key) {
        for (auto i : hs[key % size])
            if (i == key)
                return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace
};
