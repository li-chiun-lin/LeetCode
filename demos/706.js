import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "706. Design HashMap";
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
    const gap = Math.min(200, (width - 48) / Math.max(1, chain.length));
    chain.forEach((entry, i) => {
        const x = mid + (i - (chain.length - 1) / 2) * gap;
        if (i) drawArrowSegment(svg, [x - gap / 2 - 10, 272], [x - gap / 2 + 9, 272], TONES.indigo.fg);
        pill(x, 272, gap - 24, entry.join(" → "), i + start === focus ? "teal" : "neutral", 40);
    });
    pill(mid, 326, 250, reply, "indigo");
}

function trace({ ops }) {
    const buckets = Array.from({ length: 16 }, () => []), result = [];
    let bucket = -1, focus = -1, reply = "Awaiting operation";
    const show = playback(() => {
        const list = buckets[bucket] ?? [];
        const start = Math.max(0, focus - 1);
        return { counts: buckets.map(a => a.length), bucket, start, focus, reply,
            chain: list.slice(start, start + 2).map(pair => [...pair]) };
    });
    show("CREATE", "Start with 16 empty chains.");
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^(put|get|remove)\(\s*(\d+)\s*(?:,\s*(\d+)\s*)?\)$/.exec(op);
        if (!match || (match[1] === "put") !== !!match[3]) throw Error("Check operation syntax.");
        const name = match[1], key = Number(match[2]);
        bucket = key % 16;
        const list = buckets[bucket];
        focus = -1;
        reply = key + " % 16 = " + bucket;
        show("HASH", "Scan from the front of bucket " + bucket + ".");
        for (let i = 0; i < list.length; ++i) {
            focus = i;
            const current = list[i][0];
            show("COMPARE", current + (current === key ? " matches " : " differs from ") + key);
            if (current === key) break;
            focus = -1;
        }
        let answer = null;
        if (name === "get") answer = focus < 0 ? -1 : list[focus][1];
        if (name === "put") {
            const value = Number(match[3]);
            if (focus >= 0) list[focus][1] = value;
            else {
                list.unshift([key, value]);
                focus = 0;
            }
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
    id: 706, title, stageOnly: true,
    subtitle: "Use key % 16 to select a bucket, then scan its chain from the front.",
    fields: [
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"put(1,1); put(2,2); get(1); get(3); put(2,1); get(2); remove(2); get(2)"}
    ],
    presets: [
        {"name":"Basic operations","input":{"ops":"put(1,1); put(2,2); get(1); get(3); put(2,1); get(2); remove(2); get(2)"}},
        {"name":"Collision","input":{"ops":"put(3,7); put(19,4); put(3,8); get(3)"}},
        {"name":"Missing key","input":{"ops":"remove(0); get(0); put(0,0); get(0)"}}
    ],
    randomInput() {
        const a = roll(16), b = a + 16;
        return { ops: `put(${a},7); put(${b},3); get(${a}); remove(${a}); get(${b})` };
    },
    code: `class MyHashMap {
    int size;
    vector<list<pair<int, int>>> hm;
public:
    /** Initialize your data structure here. */
    MyHashMap() {
        size = 16;
        hm.resize(size);
    }
\x20\x20\x20\x20
    /** value will always be non-negative. */
    void put(int key, int value) {
        for (auto &p : hm[key % size])
            if (p.first == key)
            {
                p.second = value;
                return;
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        hm[key % size].push_front(make_pair(key, value));
    }
\x20\x20\x20\x20
    /** Returns the value to which the specified key is mapped, or -1 if this map contains no mapping for the key */
    int get(int key) {
        for (auto &p : hm[key % size])
            if (p.first == key)
                return p.second;
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
\x20\x20\x20\x20
    /** Removes the mapping of the specified value key if this map contains a mapping for the key */
    void remove(int key) {
        for (auto &p : hm[key % size])
            if (p.first == key)
            {
                hm[key % size].remove(p);
                break;
            }
    }
};`.split("\n"),
    trace
};
