import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "611. Valid Triangle Number";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 420, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 420 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 420 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ pill, w }, { cells, caption, total }) {
    pill(w / 2, 105, w - 64, caption, "indigo");
    const pitch = Math.min(96, (w - 50) / cells.length);
    cells.forEach(({ index, value, tag, tone }, i) => {
        const x = w / 2 + (i - (cells.length - 1) / 2) * pitch;
        pill(x, 157, pitch - 4, index);
        pill(x, 203, pitch - 4, value, tone, 48);
        if (tag) pill(x, 253, pitch - 4, tag, tone);
    });
    pill(w / 2, 303, w - 76, total, "teal");
}

function trace({ nums }) {
    const a = [...nums].sort((x, y) => x - y);
    const { show, finish } = playback();
    let count = 0;
    function frame(i, j, k) {
        return () => {
            const indices = a.length <= 8 ? [...a.keys()] : j == null ? [0, 1, 2, 3, a.length - 3, a.length - 2, a.length - 1] :
                [...new Set([i, j, j + 1, k - 1, k, a.length - 1])]
                    .filter(x => x >= 0 && x < a.length).sort((x, y) => x - y);
            return {
                caption: k == null ? "Sorted side lengths" : a[i] + " + " + a[j] + "  ·  k = " + k,
                total: "Triangles  " + count,
                cells: indices.map(index => {
                    const tag = index === i ? "i" : index === j ? "j" : index === k ? "k" : "";
                    return { index, value: a[index], tag,
                        tone: tag === "k" ? "crimson" : tag ? "brass" : index > j && index < k ? "teal" : "neutral" };
                })
            };
        };
    }
    show("SORT", "Choose two smaller sides.", frame(0));
    for (let i = 0; i < a.length; i++) {
        if (!a[i]) {
            show("SKIP", "Zero cannot form a side.", frame(i));
            continue;
        }
        let k = i + 2;
        for (let j = i + 1; j < a.length; j++) {
            while (k < a.length && a[i] + a[j] > a[k]) {
                k++;
                show("ADVANCE", "The previous k fits. Move right.", frame(i, j, k));
            }
            count += k - j - 1;
            show("COUNT", "Add k − j − 1 = " + (k - j - 1), frame(i, j, k));
        }
    }
    return finish(count, "Return " + count, frame(0));
}

export default {
    id: 611, title, stageOnly: true,
    subtitle: "Sort the sides and advance the first excluded index k for each fixed i.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"2,2,3,4"}
    ],
    presets: [
        {"name":"Equal sides","input":{"nums":[2,2,3,4]}},
        {"name":"Skip zeros","input":{"nums":[0,0,4,2,3,4]}},
        {"name":"Degenerate","input":{"nums":[1,2,3]}},
        {"name":"Too few","input":{"nums":[2]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    int triangleNumber(vector<int>& nums) {
        int n = nums.size();
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(nums), end(nums));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (nums[i] == 0)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int k = i + 2;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = i + 1; j < n; ++j)
            {
                while (k < n && nums[i] + nums[j] > nums[k])
                    ++ k;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                cnt += k - j - 1;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace
};
