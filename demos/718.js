import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "718. Maximum Length of Repeated Subarray";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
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
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ mid, width, pill }, { rows, cols, cells, row, col, best }) {
    const pitch = Math.min(78, (width - 52) / (cols.length + 1));
    const x = j => mid + (j + 1 - cols.length / 2) * pitch;
    const y = i => 185 + (i + 1 - rows.length / 2) * 35;
    cols.forEach((v, j) => pill(x(j), y(-1), pitch - 5, v, j === col ? "brass" : "indigo", 29));
    rows.forEach((v, i) => {
        pill(x(-1), y(i), pitch - 5, v, i === row ? "brass" : "indigo", 29);
        cells[i].forEach((n, j) => {
            const tone = i === row && j === col ? "brass" : n ? "teal" : "neutral";
            pill(x(j), y(i), pitch - 5, n ?? "·", tone, 29);
        });
    });
    pill(mid, 310, 224, "Longest run = " + best, "emerald");
}

function trace({ nums1, nums2 }) {
    const show = playback();
    const dp = Array.from({ length: nums1.length + 1 }, () => new Int32Array(nums2.length + 1));
    let best = 0, i = 0, j = 0, end = [0, 0];
    function snapshot(done = false) {
        const a = Math.max(0, Math.min(i - 3, nums1.length - 5));
        const b = Math.max(0, Math.min(j - 4, nums2.length - 7));
        const rows = nums1.slice(a, a + 5), cols = nums2.slice(b, b + 7);
        const cells = rows.map((_, r) => cols.map((_, c) =>
            !done && (a + r > i || (a + r === i && b + c > j)) ? null : dp[a + r + 1][b + c + 1]));
        return { rows, cols, cells, row: i - a, col: j - b, best };
    }
    for (i = 0; i < nums1.length; ++i) {
        for (j = 0; j < nums2.length; ++j) {
            const equal = nums1[i] === nums2[j];
            if (equal) {
                dp[i + 1][j + 1] = dp[i][j] + 1;
                if (dp[i + 1][j + 1] > best) {
                    best = dp[i + 1][j + 1];
                    end = [i, j];
                }
            }
            show(equal ? "EXTEND" : "MISMATCH", "dp[" + (i + 1) + "][" + (j + 1) + "] = " +
                (equal ? dp[i][j] + " + 1" : "0"), snapshot);
        }
    }
    [i, j] = end;
    return show("COMPLETE", "Maximum shared length = " + best, () => snapshot(true), best);
}

export default {
    id: 718, title, stageOnly: true,
    subtitle: "Each equal pair extends a common suffix from the upper-left diagonal.",
    fields: [
        {"key":"nums1","label":"Row values","type":"array","placeholder":"1,2,3,2,1"},
        {"key":"nums2","label":"Column values","type":"array","placeholder":"3,2,1,4,7"}
    ],
    presets: [
        {"name":"Shared tail","input":{"nums1":[1,2,3,2,1],"nums2":[3,2,1,4,7]}},
        {"name":"All equal","input":{"nums1":[0,0,0],"nums2":[0,0]}},
        {"name":"Disjoint","input":{"nums1":[2,4],"nums2":[1,3]}}
    ],
    randomInput() {
        const sequence = () => Array.from({ length: 5 }, () => roll(4));
        return { nums1: sequence(), nums2: sequence() };
    },
    code: `class Solution {
public:
    int findLength(vector<int>& nums1, vector<int>& nums2) {
        int n1 = nums1.size();
        int n2 = nums2.size();
        int ret = 0;
        vector<vector<int>> dp(n1 + 1, vector<int>(n2 + 1));

        for (int i = 0; i < n1; ++i)
            for (int j = 0; j < n2; ++j)
                if (nums1[i] == nums2[j])
                {
                    dp[i + 1][j + 1] = dp[i][j] + 1;
                    ret = max(ret, dp[i + 1][j + 1]);
                }

        return ret;
    }
};`.split("\n"),
    trace
};
