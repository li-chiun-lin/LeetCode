import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1483. Kth Ancestor of a Tree Node";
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

function trace({ n, parent, ops }) {
    if (parent.length !== n || parent[0] !== -1 ||
        parent.slice(1).some(p => !Number.isInteger(p) || p < 0 || p >= n))
        throw Error("Supply one parent per node with −1 at the root.");
    const show = playback(), result = [], nodes = parent.map((_, i) => i);
    const dp = Array.from({ length: 20 }, () => Array(n).fill(-1));
    dp[0] = [...parent];
    const level = (i, from) => [2 ** i + " up", dp[i], nodes.map(j => j === from ? "brass" : "neutral")];
    show("PARENTS", "Level zero stores each direct parent.", [["Node", nodes], level(0)]);
    for (let i = 1; i < 20; i++) {
        const prev = dp[i - 1];
        for (let j = 0; j < n; j++)
            if (prev[j] !== -1) dp[i][j] = prev[prev[j]];
        if (prev.some(x => x !== -1))
            show("DOUBLE", "Chain two jumps of " + 2 ** (i - 1) + " to climb " + 2 ** i + ".",
                [["Node", nodes], level(i - 1), level(i)]);
    }
    if (dp[19].some(x => x !== -1)) throw Error("Parent links must form a rooted tree.");
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        const match = /^getKthAncestor\(\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(raw.trim());
        if (!match) throw Error("Use getKthAncestor(node, k).");
        let node = Number(match[1]);
        const k = Number(match[2]);
        if (node >= n || k > n || !k) throw Error("Use a valid node and k between 1 and n.");
        for (let i = 0; i < 20; i++) {
            if (!(k & (1 << i))) continue;
            const from = node;
            node = dp[i][from];
            show("BIT " + i, node === -1 ? "The jump passes the root. Return −1." :
                "Climb " + 2 ** i + " from " + from + " to " + node + ".",
                [["Query", [raw.trim()]], ["Binary k", [k.toString(2)]], ["Node", nodes],
                    level(i, from), ["Reached", [node], [node === -1 ? "crimson" : "teal"]]]);
            if (node === -1) break;
        }
        result.push(node);
    }
    return show("COMPLETE", "Answers follow query order. −1 means no ancestor.",
        [["Node", nodes], level(0), ["Answers", result, result.map(v => v < 0 ? "crimson" : "emerald")]], result);
}

export default {
    id: 1483, title, stageOnly: true,
    subtitle: "Build twenty ancestor levels and follow the set bits of each query from low to high.",
    fields: [
        {"key":"n","type":"number","label":"Nodes","placeholder":"7"},
        {"key":"parent","type":"array","label":"Parents","placeholder":"-1,0,0,1,1,2,2"},
        {"key":"ops","type":"text","label":"Queries separated by semicolons","placeholder":"getKthAncestor(3, 1); getKthAncestor(5, 2); getKthAncestor(6, 3)"}
    ],
    presets: [
        {"name":"Branches","input":{"n":7,"parent":[-1,0,0,1,1,2,2],"ops":"getKthAncestor(3, 1); getKthAncestor(5, 2); getKthAncestor(6, 3)"}},
        {"name":"Combined jumps","input":{"n":6,"parent":[-1,0,1,2,3,4],"ops":"getKthAncestor(5, 5); getKthAncestor(4, 3)"}},
        {"name":"Root","input":{"n":1,"parent":[-1],"ops":"getKthAncestor(0, 1)"}}
    ],
    randomInput() {
        const n = 7, parent = Array.from({ length: n }, (_, i) => i ? roll(i) : -1);
        const calls = Array.from({ length: 3 }, () => "getKthAncestor(" + roll(n) + ", " + (1 + roll(n)) + ")");
        return { n, parent, ops: calls.join("; ") };
    },
    code: `class TreeAncestor {
    vector<vector<int>> dp;
public:
    TreeAncestor(int n, vector<int>& parent) {
        dp = vector<vector<int>>(20, vector<int>(n, -1));

        dp[0] = parent;

        for (int i = 1; i < 20; ++i)
            for (int j = 0; j < n; ++j)
                if (dp[i - 1][j] != -1)
                    dp[i][j] = dp[i - 1][dp[i - 1][j]];
    }

    int getKthAncestor(int node, int k) {
        for (int i = 0; i < 20; ++i)
            if (k & (1 << i))
                if ((node = dp[i][node]) == -1)
                    return -1;

        return node;
    }
};`.split("\n"),
    trace
};
