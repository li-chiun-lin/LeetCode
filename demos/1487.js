import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1487. Making File Names Unique";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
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

function trace({ names }) {
    if (typeof names === "string") names = JSON.parse(names);
    if (!Array.isArray(names) || names.some(x => typeof x !== "string"))
        throw Error("Provide a JSON array of names.");
    const show = playback(), hit = new Map(), ret = [];
    const rows = (i, candidate) => [
        ["Requests", names, names.map((_, j) => j === i ? "brass" : "neutral")],
        ["Try", [candidate], [hit.has(candidate) ? "crimson" : "teal"]],
        ["Assigned", ret],
        ["Next k", ret.map(x => hit.get(x))]
    ];
    for (const [i, name] of names.entries()) {
        let k = hit.get(name), candidate = name;
        if (k) {
            do {
                candidate = name + "(" + k++ + ")";
                show("PROBE", hit.has(candidate) ? "Taken. Advance the suffix." : "This suffix is available.",
                    rows(i, candidate));
            } while (hit.has(candidate));
            hit.set(name, k);
        }
        hit.set(candidate, 1);
        ret.push(candidate);
        show("RESERVE", "Reserve " + candidate + " and start its counter at 1.",
            rows(i, candidate).filter(([label]) => label !== "Try"));
    }
    return show("COMPLETE", "Return assigned names in request order.",
        [["Requests", names], ["Assigned", ret, ret.map(() => "emerald")]], ret);
}

export default {
    id: 1487, title, stageOnly: true,
    subtitle: "Remember the next suffix for each name and skip occupied candidates.",
    fields: [
        {"key":"names","type":"text","label":"Folder names (JSON)","placeholder":"[\"gta\",\"gta(1)\",\"gta\",\"avalon\",\"gta\"]"}
    ],
    presets: [
        {"name":"Occupied suffix","input":{"names":"[\"gta\",\"gta(1)\",\"gta\",\"avalon\",\"gta\"]"}},
        {"name":"Nested","input":{"names":"[\"a\",\"a\",\"a(1)\",\"a(1)\"]"}},
        {"name":"Fresh names","input":{"names":"[\"one\",\"two\",\"three\"]"}}
    ],
    randomInput() {
        const pool = ["a", "a(1)", "b", "a"];
        return { names: JSON.stringify(Array.from({ length: 6 }, () => pool[roll(pool.length)])) };
    },
    code: `class Solution {
public:
    vector<string> getFolderNames(vector<string>& names) {
        map<string, int> hit;
        int n = names.size();
        vector<string> ret(n);

        for (int i = 0; i < n; ++i)
        {
            int k = hit[names[i]];
            if (k)
            {
                string str = "";

                do
                {
                    str = names[i] + "(" + to_string(k ++) + ")";
                } while (hit[str]);

                hit[names[i]] = k;
                ++ hit[str];
                ret[i] = str;
            }
            else
            {
                ++ hit[names[i]];
                ret[i] = names[i];
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
