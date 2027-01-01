import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "981. Time Based Key-Value Store";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function upperBound(history, time) {
    let lo = 0, hi = history.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (history[mid][0] <= time) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

function trace({ ops }) {
    const show = playback(), map = new Map(), result = [];
    const returns = () => [result.length > 6 ? "Last 6" : "Returns",
        result.slice(-6).map(v => JSON.stringify(v))];
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        const match = /^(set|get)\(\s*([\w.-]+)\s*,\s*(?:([\w.-]+)\s*,\s*)?(\d+)\s*\)$/.exec(raw.trim());
        if (!match || (match[1] === "set") !== (match[3] !== undefined))
            throw Error("Use set(key,value,time) or get(key,time).");
        const [, op, key, value, stamp] = match;
        const time = Number(stamp);
        if (!map.has(key)) map.set(key, []);
        const history = map.get(key);
        const bound = upperBound(history, time);
        let index = bound - 1;
        if (op === "set") {
            if (history[index]?.[0] === time) history[index][1] = value;
            else history.splice(++index, 0, [time, value]);
            result.push(null);
        } else result.push(history[index]?.[1] ?? "");
        show(op.toUpperCase(), op === "set" ? "Store the value in timestamp order."
            : bound ? "Step back from the upper bound." : "No eligible timestamp. Return an empty string.", () => {
            const start = Math.max(0, Math.min(index - 2, history.length - 5));
            const window = history.slice(start, start + 5);
            const colors = window.map((_, i) => start + i === index ? "teal"
                : op === "get" && start + i === bound ? "brass" : "neutral");
            return [
                ["Call", [raw.trim()], ["brass"]],
                ["Time", window.map(v => v[0]), colors],
                ["Value", window.map(v => v[1]), colors],
                returns()
            ];
        });
    }
    return show("COMPLETE", result.length + " operations processed.", () => [
        ["Keys", [map.size]], returns()
    ], result);
}

export default {
    id: 981, title, stageOnly: true,
    subtitle: "Find the first later timestamp, then step back to the latest eligible value.",
    fields: [
        {"key":"ops","type":"text","label":"Commands separated by semicolons","placeholder":"set(foo,bar,1); get(foo,1); get(foo,3); set(foo,bar2,4); get(foo,4); get(foo,5)"}
    ],
    presets: [
        {"name":"Versions","input":{"ops":"set(foo,bar,1); get(foo,1); get(foo,3); set(foo,bar2,4); get(foo,4); get(foo,5)"}},
        {"name":"Before the first write","input":{"ops":"get(x,1); set(x,red,3); get(x,2); get(x,3)"}},
        {"name":"Separate keys","input":{"ops":"set(a,one,1); set(b,two,2); get(a,3); get(b,1)"}}
    ],
    randomInput() {
        const t = 2 + roll(8);
        return { ops: "set(k,red,1); set(k,blue," + t + "); get(k," + (t - 1) + "); get(k," + t + ")" };
    },
    code: `class TimeMap {
    unordered_map<string, map<int, string>> mp;

public:
    TimeMap() {

    }

    void set(string key, string value, int timestamp) {
        mp[key][timestamp] = value;
    }

    string get(string key, int timestamp) {
        auto it = mp[key].upper_bound(timestamp);

        if (it == begin(mp[key]))
            return "";

        return (--it)->second;
    }
};`.split("\n"),
    trace
};
