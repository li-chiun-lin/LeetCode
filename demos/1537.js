import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1537. Get the Maximum Score";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ nums1, nums2 }) {
    const show = playback();
    let i = 0, j = 0, s1 = 0, s2 = 0, ans = 0;
    const track = (name, values, p) => [name, values, values.map((_, x) =>
        x === p ? "brass" : x < p ? "teal" : "neutral")];
    const build = () => [
        track("Path A", nums1, i), track("Path B", nums2, j),
        ["Segments", ["A " + s1, "B " + s2], [s1 >= s2 ? "emerald" : "neutral", s2 >= s1 ? "emerald" : "neutral"]],
        ["Banked", [ans], ["indigo"]]
    ];
    show("START", "Gold marks each next value.", build);
    function advance(first) {
        const x = first ? nums1[i++] : nums2[j++];
        if (first) s1 += x;
        else s2 += x;
        show(first ? "PATH A" : "PATH B", "Add " + x + " to segment " + (first ? "A" : "B") + ".", build);
    }
    while (i < nums1.length && j < nums2.length) {
        if (nums1[i] < nums2[j]) advance(true);
        else if (nums1[i] > nums2[j]) advance(false);
        else {
            const x = nums1[i], best = Math.max(s1, s2);
            show("CROSSING", "Take " + best + " plus the shared " + x + ".", build);
            ans += x + best;
            i++;
            j++;
            s1 = s2 = 0;
            show("RESET", "Bank the gain and restart both segments.", build);
        }
    }
    while (i < nums1.length) advance(true);
    while (j < nums2.length) advance(false);
    const result = (ans + Math.max(s1, s2)) % 1000000007;
    return show("SCORE", "Banked + larger tail, mod 1000000007 = " + result, build, result);
}

export default {
    id: 1537, title, stageOnly: true,
    subtitle: "Accumulate two segment sums. At each shared value, take the larger sum and count the crossing once.",
    fields: [
        {"key":"nums1","type":"array","label":"Increasing path A","placeholder":"2,4,5,8,10"},
        {"key":"nums2","type":"array","label":"Increasing path B","placeholder":"4,6,8,9"}
    ],
    presets: [
        {"name":"Switch paths","input":{"nums1":[2,4,5,8,10],"nums2":[4,6,8,9]}},
        {"name":"No crossing","input":{"nums1":[1,3,5],"nums2":[2,4,6]}},
        {"name":"Shared path","input":{"nums1":[2,5,7],"nums2":[2,5,7]}}
    ],
    randomInput() {
        const path = () => Array.from({ length: 6 }, (_, i) => 3 * i + 1 + roll(3));
        return { nums1: path(), nums2: path() };
    },
    code: `class Solution {
public:
    int maxSum(vector<int>& nums1, vector<int>& nums2) {
        int m = 1e9 + 7;
        long long int ans = 0, s1 = 0, s2 = 0;
        int i = 0, j = 0;

        while (i < size(nums1) && j < size(nums2))
        {
            if (nums1[i] < nums2[j])
                s1 += nums1[i ++];
            else if (nums1[i] > nums2[j])
                s2 += nums2[j ++];
            else
            {
                ans += nums1[i] + max(s1, s2);
                ++ i;
                ++ j;
                s1 = 0;
                s2 = 0;
            }
        }

        while (i < size(nums1))
            s1 += nums1[i ++];

        while (j < size(nums2))
            s2 += nums2[j ++];

        return (ans + max(s1, s2)) % m;
    }
};`.split("\n"),
    trace
};
