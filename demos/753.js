import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "753. Cracking the Safe";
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

function trace({ n, k }, mode) {
    if (![n, k].every(v => Number.isInteger(v) && v >= 1 && v <= 3))
        throw Error("Use integers from 1 to 3.");
    const show = playback(), target = k ** n;
    const mapped = mode === "map", last = new Map();
    let pwd = "0".repeat(mapped ? n - 1 : n);
    const visited = new Set(mapped ? [] : [pwd]);
    const tail = () => pwd.slice(pwd.length - n + 1);
    const build = () => {
        const rows = [
            ["Password", [pwd || "∅"], ["teal"], 540],
            ["Window", [...pwd.slice(-n)], Array(n).fill("brass"), 52],
            ["Covered", [(pwd.length - n + 1) + " / " + target], ["emerald"]]
        ];
        const entries = mapped ? [...last].map(([s, d]) => (s || "ε") + "→" + d) : [...visited];
        for (let i = 0; i < entries.length; i += 6) {
            const cells = entries.slice(i, i + 6);
            rows.push([i ? "…" : mapped ? "Suffix map" : "Visited", cells,
                cells.map(v => v === pwd.slice(-n) ? "brass" : "teal"), 86]);
        }
        return rows;
    };
    show("SEED", mapped ? "Start with n − 1 zeros and an empty map." : "Mark the all-zero window as visited.", build);
    function append(word, digit) {
        visited.add(word);
        pwd += digit;
        show("APPEND", "Append " + digit + " to cover " + word + ".", build);
    }
    function dfs() {
        if (visited.size === target) return true;
        const prefix = tail();
        for (let d = 0; d < k; d++) {
            const word = prefix + d;
            if (visited.has(word)) continue;
            append(word, d);
            if (dfs()) return true;
            pwd = pwd.slice(0, -1);
            visited.delete(word);
            show("UNDO", "Release " + word + " and try the next digit.", build);
        }
        return false;
    }
    if (mode === "dfs") dfs();
    else for (let i = target; i > 0; i--) {
        const prefix = tail();
        if (mapped) {
            const d = (last.get(prefix) ?? k) - 1;
            last.set(prefix, d);
            pwd += d;
            show("DECREMENT", "Suffix " + (prefix || "ε") + " now maps to " + d + ".", build);
        } else {
            for (let d = k - 1; d >= 0; d--) {
                if (visited.has(prefix + d)) continue;
                append(prefix + d, d);
                break;
            }
        }
    }
    return show("COMPLETE", "All " + target + " windows fit in " + pwd.length + " digits.", build, pwd);
}

export default {
    id: 753, title, stageOnly: true,
    subtitle: "Extend the password until every possible window appears once.",
    fields: [
        {"key":"n","type":"number","label":"Window length (1–3)","placeholder":"2"},
        {"key":"k","type":"number","label":"Digit count (1–3)","placeholder":"2"}
    ],
    presets: [
        {"name":"Binary pairs","input":{"n":2,"k":2}},
        {"name":"Binary triples","input":{"n":3,"k":2}},
        {"name":"Three digits","input":{"n":2,"k":3}},
        {"name":"Single digit","input":{"n":1,"k":3}}
    ],
    randomInput() {
        return { n: 1 + roll(3), k: 1 + roll(3) };
    },
    approaches: [
        {
            name: "C++ · Backtracking DFS",
            subtitle: "Try digits in ascending order and undo dead ends.",
            code: `class Solution {
    bool dfs(string& pwd, set<string>& visited, int target, int n, int k)
    {
        if (visited.size() == target)
            return true;

        string tail = pwd.substr(pwd.size() - n + 1);

        for (char c = '0'; c < '0' + k; ++c)
        {
            tail.push_back(c);

            if (visited.count(tail) == 0)
            {
                visited.insert(tail);
                pwd.push_back(c);

                if (dfs(pwd, visited, target, n, k))
                    return true;

                pwd.pop_back();
                visited.erase(tail);
            }

            tail.pop_back();
        }

        return false;
    }

public:
    string crackSafe(int n, int k) {
        string pwd(n, '0');
        set<string> visited;

        visited.insert(pwd);

        dfs(pwd, visited, pow(k, n), n, k);

        return pwd;
    }
};`.split("\n"),
            trace: input => trace(input, "dfs")
        },
        {
            name: "C++ · Highest unused digit",
            subtitle: "Scan digits from high to low for each suffix.",
            code: `class Solution {
public:
    string crackSafe(int n, int k) {
        string pwd(n, '0');
        set<string> visited;
        visited.insert(pwd);

        for (int i = pow(k, n); i; --i)
        {
            string tail = pwd.substr(pwd.size() - n + 1);
            tail.push_back('-');

            for (char c = '0' + k - 1; c >= '0'; --c)
            {
                tail.back() = c;
                if (visited.count(tail) == 0)
                {
                    visited.insert(tail);
                    pwd.push_back(c);
                    break;
                }
            }
        }

        return pwd;
    }
};`.split("\n"),
            trace: input => trace(input, "greedy")
        },
        {
            name: "C++ · Map-tracked greedy",
            subtitle: "Decrement the digit stored for each suffix.",
            code: `class Solution {
public:
    string crackSafe(int n, int k) {
        string pwd(n - 1, '0');
        map<string, char> visited;

        for (int i = pow(k, n); i; --i)
        {
            string tail = pwd.substr(pwd.size() - n + 1);
            char c = (visited.count(tail) ? visited[tail] : '0' + k) - 1;
            visited[tail] = c;
            pwd.push_back(c);
        }

        return pwd;
    }
};`.split("\n"),
            trace: input => trace(input, "map")
        }
    ]
};
