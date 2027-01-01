import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1146. Snapshot Array";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ length, ops }) {
    if (!Number.isInteger(length) || length < 1 || length > 50000) throw Error("Choose a length from 1 to 50000.");
    const arr = Array.from({ length }, () => []), show = playback(), result = [];
    let id = 0;
    const returns = () => [result.length > 6 ? "Last 6" : "Returns", result.slice(-6).map(String)];
    for (const raw of ops.split(";")) {
        const call = raw.trim();
        if (!call) continue;
        if (/^snap\s*\(\s*\)$/.test(call)) {
            result.push(id++);
            show("SNAP", "Save snapshot " + (id - 1) + " and advance the write ID.", () => [
                ["Saved", [id - 1], ["emerald"]], ["Next ID", [id], ["brass"]], returns()
            ]);
            continue;
        }
        const match = /^(set|get)\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(call);
        if (!match) throw Error("Use set(i,v), snap() or get(i,s).");
        const i = Number(match[2]), arg = Number(match[3]), history = arr[i];
        const write = match[1] === "set";
        if (!history || arg > 1e9 || (!write && arg >= id)) throw Error("Check the index, value or saved snapshot ID.");
        let index, note;
        if (write) {
            const replace = history.at(-1)?.[0] === id;
            index = history.length - Number(replace);
            history[index] = [id, arg];
            result.push(null);
            note = replace ? "Replace this ID’s previous write." : "Append a write at ID " + id + ".";
        } else {
            let lo = 0, hi = history.length;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (history[mid][0] <= arg) lo = mid + 1;
                else hi = mid;
            }
            index = lo - 1;
            result.push(history[index]?.[1] ?? 0);
            note = lo ? "Step back from the first later ID." : "No earlier write. Return zero.";
        }
        show(write ? "SET" : "GET", note, () => {
            const start = Math.max(0, index - 2), window = history.slice(start, start + 4);
            const tones = window.map((_, j) => start + j === index ? "teal" :
                !write && start + j === index + 1 ? "brass" : "neutral");
            return [
                ["Call", [call], ["indigo"]],
                ["Write ID", window.map(pair => pair[0]), tones],
                ["Value", window.map(pair => pair[1]), tones], returns()
            ];
        });
    }
    return show("COMPLETE", result.length + " operations processed.", () => [
        ["Length", [length]], ["Snapshots", [id], ["emerald"]], returns()
    ], result);
}

export default {
    id: 1146, title, stageOnly: true,
    subtitle: "Keep each index’s writes in snapshot order. Find the first later write and step back.",
    fields: [
        {key: "length", type: "number", label: "Array length", placeholder: "3"},
        {key: "ops", type: "text", label: "set(i,v); snap(); get(i,s)", placeholder: "set(0,5); snap(); set(0,6); get(0,0)"}
    ],
    presets: [
        {name: "Read the past", input: {length: 3, ops: "set(0,5); snap(); set(0,6); get(0,0)"}},
        {name: "Overwrite", input: {length: 2, ops: "set(1,3); set(1,8); snap(); get(1,0)"}},
        {name: "Initial zero", input: {length: 2, ops: "snap(); set(0,9); snap(); get(0,0); get(0,1); get(1,1)"}}
    ],
    randomInput() {
        const length = 2 + roll(5), i = roll(length);
        return { length, ops: `set(${i},${roll(20)}); snap(); set(${i},${roll(20)}); snap(); get(${i},0); get(${i},1)` };
    },
    code: `class SnapshotArray {
    vector<map<int, int>> arr;
    int id;
public:
    SnapshotArray(int length) {
        arr = vector<map<int, int>>(length);
        id = 0;
    }

    void set(int index, int val) {
        arr[index][id] = val;
    }

    int snap() {
        return id ++;
    }

    int get(int index, int snap_id) {
        auto it = arr[index].upper_bound(snap_id);

        if (it == begin(arr[index]))
            return 0;

        -- it;

        return it->second;
    }
};`.split("\n"),
    trace
};
