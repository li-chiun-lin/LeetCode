import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "756. Pyramid Transition Matrix";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ bottom, allowed }) {
    const rules = typeof allowed === "string" ? JSON.parse(allowed) : allowed;
    if (!/^[A-F]{1,6}$/.test(bottom) || !Array.isArray(rules) || !rules.every(v => /^[A-F]{3}$/.test(v)))
        throw Error("Use up to six base letters and triples from A to F.");
    const nxt = new Map(), show = playback(), levels = [bottom];
    for (const rule of rules) {
        const pair = rule.slice(0, 2);
        if (!nxt.has(pair)) nxt.set(pair, []);
        nxt.get(pair).push(rule[2]);
    }
    const build = () => Array.from({ length: bottom.length }, (_, r) => {
        const h = bottom.length - 1 - r;
        const cells = [...(levels[h] ?? "").padEnd(r + 1, "·")];
        return [h ? "Level " + h : "Base", cells,
            cells.map(v => v === "·" ? "neutral" : h === levels.length - 1 ? "brass" : "teal"), 46];
    });
    function dfs(row, top) {
        if (top.length === row.length - 1) return !top || dfs(top, "");
        const pair = row.slice(top.length, top.length + 2);
        const h = bottom.length - row.length + 1;
        for (const cap of nxt.get(pair) ?? []) {
            levels[h] = top + cap;
            show("STACK", pair + " supports " + cap + ".", build);
            if (dfs(row, top + cap)) return true;
            levels.length = h;
            if (top) levels.push(top);
            show("UNDO", "Remove " + cap + " above " + pair + " and retry.", build);
        }
        if (!nxt.has(pair)) show("BLOCKED", "No cap fits " + pair + ".", build);
        return false;
    }
    show("BASE", "Build the next row from left to right.", build);
    const result = dfs(bottom, "");
    return show("COMPLETE", result ? "Apex reached · true" : "All branches failed · false", build, result);
}

export default {
    id: 756, title, stageOnly: true,
    subtitle: "Try each allowed cap in input order. Backtrack when a pair has no way to reach the apex.",
    fields: [
        {"key":"bottom","type":"text","label":"Bottom (A–F)","placeholder":"BCD"},
        {"key":"allowed","type":"text","label":"Allowed triples (JSON)","placeholder":"[\"BCC\",\"CDE\",\"CEA\",\"FFF\"]"}
    ],
    presets: [
        {"name":"Build to apex","input":{"bottom":"BCD","allowed":"[\"BCC\",\"CDE\",\"CEA\",\"FFF\"]"}},
        {"name":"Retry a cap","input":{"bottom":"ABC","allowed":"[\"ABA\",\"ABD\",\"BCE\",\"DEF\"]"}},
        {"name":"Blocked","input":{"bottom":"AAAA","allowed":"[\"AAB\",\"AAC\",\"BCD\"]"}}
    ],
    randomInput() {
        const bottom = Array.from({ length: 3 + roll(3) }, () => "ABC"[roll(3)]).join("");
        const rules = new Set();
        for (let row = bottom; row.length > 1;) {
            let next = "";
            for (let i = 1; i < row.length; i++) {
                const cap = "ABCDEF"[roll(6)];
                rules.add(row.slice(i - 1, i + 1) + cap);
                next += cap;
            }
            row = next;
        }
        return { bottom, allowed: JSON.stringify([...rules]) };
    },
    code: `class Solution {
    bool dfs(string& bottom, string top, vector<vector<vector<char>>>& nxt)
    {
        if (top.size() == bottom.size() - 1)
            return top.empty() ? true : dfs(top, {}, nxt);

        for (auto v : nxt[bottom[top.size()] - 'A'][bottom[top.size() + 1] - 'A'])
            if (dfs(bottom, top + v, nxt))
                return true;

        return false;
    }

public:
    bool pyramidTransition(string bottom, vector<string>& allowed) {
        vector<vector<vector<char>>> nxt(6, vector<vector<char>>(6));

        for (auto& a : allowed)
            nxt[a[0] - 'A'][a[1] - 'A'].push_back(a[2]);

        return dfs(bottom, {}, nxt);
    }
};`.split("\n"),
    trace
};
