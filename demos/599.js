import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, paint, complete = false) {
        if (!complete && steps.length >= 100) {
            truncated = true;
            return;
        }
        steps.push({ title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920, mid = width / 2;
                const svg = createAtelierCanvas(width, 450, note);
                drawAtelierHeader(svg, { width, title: mobile ? "599 · Index sums" : "599. Minimum Index Sum of Two Lists",
                    badgeText: title, badgeTone: complete ? "emerald" : "brass" });
                drawCard(svg, 16, 72, width - 32, 302);
                const pill = (x, y, w, value, tone = "neutral", h = 32) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
                const shape = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));
                paint({ svg, mobile, width, mid, pill, shape });
                pill(mid, 410, width - 32, note, complete ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, paint) {
        show("COMPLETE", note, paint, true);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {
        show, finish,
        get full() {
            if (steps.length >= 100) truncated = true;
            return truncated;
        }
    };
}

function lists(input) {
    return [input.list1, input.list2].map(s => s.split(",").map(v => v.trim()).filter(Boolean));
}

function board(list1, list2, ret) {
    return (i, j, detail, hit = false) => {
        const winners = ret.join(", ");
        return ({ mid, width, pill, shape }) => {
            const dx = (width - 44) / 4;
            pill(mid, 104, width - 70, detail, "indigo");
            if (i >= 0 && j >= 0) shape("line", { x1: mid-dx, x2: mid+dx, y1: 229, y2: 229,
                stroke: hit ? PALETTE.emerald : PALETTE.brass, "stroke-width": 4 });
            [list1, list2].forEach((list, side) => {
                const x = mid + (side ? dx : -dx), focus = side ? j : i;
                pill(x, 146, 113, "list" + (side+1), "teal", 26);
                for (let d = -1; d <= 1; d++) {
                    const k = Math.max(0, focus) + d;
                    if (k < 0 || k >= list.length) continue;
                    const name = list[k].length > 17 ? list[k].slice(0,16) + "…" : list[k];
                    pill(x, 229 + d*42, 2*dx - 20, k + " · " + name,
                        k === focus ? hit ? "emerald" : "brass" : "neutral");
                }
            });
            pill(mid, 335, width - 64, "ret   " + (winners.length > 34 ? winners.slice(0,33) + "…" : winners || "∅"), "emerald");
        };
    };
}

function indexed(input) {
    const [list1, list2] = lists(input), player = playback();
    const m = new Map(), idx = Array(list2.length).fill(-1), ret = [];
    const scene = board(list1, list2, ret);
    for (let i = list1.length - 1; i >= 0; i--) {
        m.set(list1[i], i + 1);
        if (!player.full) player.show("INDEX", "Store position plus one.", scene(i,-1,"m entry = " + (i+1)));
    }
    let min = 2147483647;
    for (let i = 0; i < list2.length; i++) {
        if (!m.has(list2[i])) m.set(list2[i], 0);
        const q = m.get(list2[i]);
        if (q) {
            min = Math.min(min, q + i);
            idx[i] = q;
        }
        if (!player.full) player.show("LOOKUP", q ? "Compare q + i with the minimum." : "Zero means no match.",
            scene(q-1,i,"q = " + q + "   min = " + (min === 2147483647 ? "∞" : min), !!q));
    }
    for (let i = 0; i < list2.length; i++) {
        const hit = idx[i] !== -1 && idx[i] + i === min;
        if (hit) ret.push(list2[i]);
        if (!player.full) player.show("COLLECT", hit ? "Append a minimum match." : "Skip this entry.",
            scene(idx[i]-1,i,"idx[" + i + "] = " + idx[i],hit));
    }
    return player.finish(ret, "Return " + ret.length + " minimum matches.", scene(-1,-1,"Second pass finished"));
}

function diagonals(input) {
    const [list1, list2] = lists(input), player = playback(), ret = [];
    const scene = board(list1, list2, ret);
    let s = 0;
    for (; s < list1.length + list2.length && !ret.length; s++) {
        for (let i = 0; i <= s; i++) {
            const j = s - i;
            if (i >= list1.length || j >= list2.length) continue;
            const hit = list1[i] === list2[j];
            if (hit) ret.push(list1[i]);
            if (!player.full) player.show("COMPARE", hit ? "Append and finish this sum." : "Different names. Keep scanning.",
                scene(i,j,"s = " + i + " + " + j + " = " + s,hit));
        }
    }
    return player.finish(ret, "Return " + ret.length + " minimum matches.", scene(-1,-1,ret.length ? "Minimum sum = " + (s-1) : "No match"));
}

export default {
    id: 599,
    title: "599. Minimum Index Sum of Two Lists",
    subtitle: "Find all common names with the smallest combined index.",
    stageOnly: true,
    fields: [
        {"key":"list1","type":"text","label":"First list · comma separated","placeholder":"Shogun,Tapioca Express,Burger King,KFC"},
        {"key":"list2","type":"text","label":"Second list · comma separated","placeholder":"KFC,Shogun,Burger King"}
    ],
    presets: [
        {"name":"Single winner","input":{"list1":"Shogun,Tapioca Express,Burger King,KFC","list2":"KFC,Shogun,Burger King"}},
        {"name":"Three ties","input":{"list1":"A,B,C","list2":"C,B,A"}},
        {"name":"Late match","input":{"list1":"Tea,Toast,Soup","list2":"Rice,Bread,Soup"}},
        {"name":"Singleton","input":{"list1":"Cafe","list2":"Cafe"}}
    ],
    randomInput() {
        const names = ["Tea", "Sushi", "Soup", "Pie", "Cafe", "Tacos"];
        const list = () => {
            const pool = names.slice();
            return Array.from({ length: 4 }, () => pool.splice(roll(pool.length), 1)[0]).join(",");
        };
        return { list1: list(), list2: list() };
    },
    approaches: [{
        name: "Ordered map and index cache",
        subtitle: "Store first-list positions plus one. Zero marks a miss. Collect ties in a second pass.",
        code: `class Solution {
public:
    vector<string> findRestaurant(vector<string>& list1, vector<string>& list2) {
        map<string, int> m;
        vector<int> idx(list2.size(), -1);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = list1.size() - 1; i >= 0; --i)
            m[list1[i]] = i + 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        int m_sum = INT_MAX;
        int q = 0;
        for (int i = 0; i < list2.size(); ++i)
        {
            q = m[list2[i]];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (q)
            {
                m_sum = min(m_sum, q + i);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                idx[i] = q;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<string> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < list2.size(); ++i)
            if (idx[i] != -1 && idx[i] + i == m_sum)
                ret.push_back(list2[i]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
        trace: indexed
    }, {
        name: "Increasing index sums",
        subtitle: "Finish the first diagonal containing any matches.",
        code: `class Solution {
public:
    vector<string> findRestaurant(vector<string>& list1, vector<string>& list2) {
        int n1 = list1.size();
        int n2 = list2.size();
        vector<string> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int s = 0; s < n1 + n2 && ret.empty(); ++s)
            for (int i = 0; i <= s; ++i)
                if (i < n1 && s - i < n2 && list1[i] == list2[s - i])
                    ret.push_back(list1[i]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
        trace: diagonals
    }]
};
