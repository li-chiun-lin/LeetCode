import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "820. Short Encoding of Words";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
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

function trace({ words }) {
    const list = typeof words === "string" ? JSON.parse(words) : words;
    if (!list.every(w => /^[a-z]{1,7}$/.test(w))) throw Error("Use lowercase words of 1 to 7 letters.");
    const node = path => ({ path, next: new Map() });
    const root = node(""), show = playback();
    for (const word of list) {
        let u = root;
        const colors = [];
        for (let i = word.length - 1; i >= 0; i--) {
            const ch = word[i], fresh = !u.next.has(ch);
            if (fresh) u.next.set(ch, node(u.path + ch));
            u = u.next.get(ch);
            colors.push(fresh ? "brass" : "teal");
            show(fresh ? "CREATE" : "REUSE", fresh ? "Add a new edge for " + ch : "Follow the existing edge for " + ch,
                () => [["Word", [word]], ["Reverse", [...u.path], colors], ["Suffix", [word.slice(i)], ["teal"]]]);
        }
    }
    const queue = [root], parts = [];
    let head = 0, h = 1, total = 0;
    const rows = () => [
        ["Height", [h], ["brass"]],
        ["Queue", queue.slice(head, head + 4).map(v => v.path || "root")],
        ["Encoding", [parts.slice(-5).join("") || "∅"], ["teal"]],
        ["Length", [total], ["emerald"]]
    ];
    while (head < queue.length) {
        const end = queue.length;
        while (head < end) {
            const u = queue[head++];
            if (!u.next.size) {
                total += h;
                parts.push([...u.path].reverse().join("") + "#");
            } else {
                for (const ch of [...u.next.keys()].sort()) queue.push(u.next.get(ch));
            }
            show(u.next.size ? "BRANCH" : "LEAF", u.next.size ? "Queue children in alphabetical order." : "Add " + h + " characters including #.",
                () => [["Path", [u.path || "root"], ["brass"]], ...rows()]);
        }
        h++;
    }
    return show("COMPLETE", "Shortest encoding · " + total + " characters", () => rows().slice(2), total);
}

export default {
    id: 820, title, stageOnly: true,
    subtitle: "Insert words backwards. At each trie leaf, add its depth plus one for the separator.",
    fields: [
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"time\",\"me\",\"bell\"]"}
    ],
    presets: [
        {"name":"Shared ending","input":{"words":"[\"time\",\"me\",\"bell\"]"}},
        {"name":"Duplicates","input":{"words":"[\"a\",\"a\",\"ba\"]"}},
        {"name":"Branching","input":{"words":"[\"cat\",\"bat\",\"at\",\"t\"]"}}
    ],
    randomInput() {
        const end = ["at", "in", "ot"][roll(3)];
        return { words: JSON.stringify([end, "b" + end, "c" + end, "dog"]) };
    },
    code: `class Solution {
    struct trie
    {
        int cnt;
        struct trie *next[26];
    };
\x20\x20\x20\x20
    // suffix insertion
    void insert(trie *obj, string &s)
    {
        for (int i = s.size() - 1; i >= 0; --i)
        {
            int idx = s[i] - 'a';
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (! obj->next[idx])
            {
                obj->cnt += 1;
                obj->next[idx] = new trie();
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            obj = obj->next[idx];
        }
    }
\x20\x20\x20\x20
public:
    int minimumLengthEncoding(vector<string>& words) {
        trie *obj = new trie();
\x20\x20\x20\x20\x20\x20\x20\x20
        // suffix trie
        for (string &w : words)
            insert(obj, w);
\x20\x20\x20\x20\x20\x20\x20\x20
        // find the height of each path from root to leaves
        queue<trie *> que;
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push(obj);
        int s = 0;
        int h = 1;
        int r = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        // BFS layer by layer traversal
        while (s = que.size())
        {
            while (s --)
            {
                auto u = que.front();
                que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                // leaf node
                if (u->cnt == 0)
                    r += h;
                // internal node
                else
                {
                    for (int v = 0; v < 26; ++v)
                        if (u->next[v])
                            que.push(u->next[v]);
                }
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ h;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return r;
    }
};`.split("\n"),
    trace
};
