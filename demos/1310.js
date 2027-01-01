import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1310. XOR Queries of a Subarray";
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
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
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

export function trace({ arr, queries }) {
    const show = playback(), acc = [0], answer = [];
    function build(l, r) {
        const start = Math.max(0, Math.min(l - 1, arr.length - 7));
        const ids = arr.slice(start, start + 7).map((_, i) => start + i);
        if (r > ids.at(-1)) ids.splice(5, 2, null, r);
        const colors = ids.map(i => i != null && i >= l && i <= r ? "brass" : "neutral");
        return [
            ["Index", ids.map(i => i ?? "…"), colors],
            ["Array", ids.map(i => i == null ? "…" : arr[i]), colors],
            ["Prefix", [l + " → " + acc[l], (r + 1) + " → " + acc[r + 1]], ["indigo", "teal"]],
            ["Answers", answer.slice(-8), answer.slice(-8).map(() => "emerald")]
        ];
    }
    for (let i = 0; i < arr.length; i++) {
        acc[i + 1] = acc[i] ^ arr[i];
        show("PREFIX", acc[i] + " XOR " + arr[i] + " = " + acc[i + 1], () => build(i, i));
    }
    for (const [l, r] of JSON.parse(queries)) {
        if (!Number.isInteger(l) || !Number.isInteger(r) || l < 0 || l > r || r >= arr.length)
            throw Error("Use valid inclusive index pairs.");
        const value = acc[l] ^ acc[r + 1];
        answer.push(value);
        show("QUERY", acc[l] + " XOR " + acc[r + 1] + " = " + value, () => build(l, r));
    }
    return show("COMPLETE", answer.length + " ranges answered in order.", () => [
        ["Prefix", acc.slice(0, 12)], ["Answers", answer.slice(0, 12), answer.slice(0, 12).map(() => "emerald")]
    ], answer);
}

export default {
    id: 1310, title, stageOnly: true,
    subtitle: "Build prefix XORs. Cancel the prefix before each inclusive interval.",
    fields: [
        {"key":"arr","type":"array","label":"Array","placeholder":"1,3,4,8"},
        {"key":"queries","type":"text","label":"Queries (JSON)","placeholder":"[[0,1],[1,2],[0,3],[3,3]]"}
    ],
    presets: [
        {"name":"Overlaps","input":{"arr":[1,3,4,8],"queries":"[[0,1],[1,2],[0,3],[3,3]]"}},
        {"name":"Cancellation","input":{"arr":[7,7,5],"queries":"[[0,1],[0,2]]"}},
        {"name":"Singleton","input":{"arr":[9],"queries":"[[0,0]]"}}
    ],
    randomInput() {
        const arr = Array.from({length: 6}, () => 1 + roll(15));
        const queries = Array.from({length: 4}, () => {
            const l = roll(6);
            return [l, l + roll(6 - l)];
        });
        return { arr, queries: JSON.stringify(queries) };
    },
    code: `class Solution {
public:
    vector<int> xorQueries(vector<int>& arr, vector<vector<int>>& queries) {
        int n = arr.size();
        int m = queries.size();
        vector<int> acc(n + 1);
        vector<int> answer(m);

        for (int i = 0; i < n; ++i)
            acc[i + 1] = acc[i] ^ arr[i];

        for (int i = 0; i < m; ++i)
            answer[i] = acc[queries[i][0]] ^ acc[queries[i][1] + 1];

        return answer;
    }
};`.split("\n"),
    trace
};
