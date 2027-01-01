import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({price, n, offer, c, m, depth}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 422, note);
    drawAtelierHeader(svg, {width: w, title: "638. Shopping Offers", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Offer search", "indigo", 14);
    function row(y, label, values, focus = -1, first = -1, last = first) {
        const left = mobile ? 104 : 166;
        pill(left / 2 + 5, y, left - 16, label, "indigo", mobile ? 13 : 16);
        const count = Math.min(values.length, mobile ? 6 : 12);
        const start = Math.max(0, Math.min(values.length - count, focus - Math.floor(count / 2)));
        const pitch = (w - left - 14) / Math.max(count, 1);
        values.slice(start, start + count).forEach((v, j) => {
            const i = start + j, x = left + (j + .5) * pitch;
            pill(x, y, pitch - 4, v, i === focus ? "brass" : i >= first && i <= last ? "teal" : "neutral");
            if (i === focus) drawArrowSegment(svg, [x, y - 31], [x, y - 19], TONES.brass.border);
        });
    }
    pill(mid, 89, w - 52, "DFS depth " + depth + " · paid " + c, "indigo");
    row(147, "Unit cost", price);
    row(202, "Needed", n, n.findIndex(x => x < 0), 0, n.length-1);
    row(257, "Bundle", offer ? offer.slice(0,-1) : ["—"]);
    pill(mid/2+8, 326, mid-28, "Offer " + (offer?.at(-1) ?? "—"), "brass");
    pill(1.5*mid-8, 326, mid-28, "Best " + (m ?? "∞"), "teal");
    pill(mid, 386, w - 36, note, "emerald", 16);
    return svg;
}

export default {
    id: 638,
    title: "638. Shopping Offers",
    subtitle: "Bound each DFS branch by buying the remainder individually. Restore quantities after trying each bundle.",
    stageOnly: true,
    fields: [
        {"key":"price","type":"array","label":"Unit prices","placeholder":"2,5"},
        {"key":"special","type":"text","label":"Bundles and cost (JSON)","placeholder":"[[3,0,5],[1,2,10]]"},
        {"key":"needs","type":"array","label":"Required quantities","placeholder":"3,2"}
    ],
    presets: [
        {"name":"Combine purchases","input":{"price":[2,5],"special":"[[3,0,5],[1,2,10]]","needs":[3,2]}},
        {"name":"Repeat bundle","input":{"price":[4,3],"special":"[[1,1,5],[3,1,11]]","needs":[2,2]}},
        {"name":"Oversupply","input":{"price":[3],"special":"[[3,1]]","needs":[2]}},
        {"name":"Nothing needed","input":{"price":[2,4],"special":"[[1,1,3]]","needs":[0,0]}}
    ],
    randomInput() {
        return {price: [2+roll(5), 2+roll(6)], special: JSON.stringify([[1,1,3+roll(5)],[2,0,2+roll(4)]]),
            needs: [roll(5), roll(5)]};
    },
    code: `class Solution {
    int dfs(vector<int>& p, vector<vector<int>>& s, vector<int>& n, int c)
    {
        for (auto x : n)
            if (x < 0)
                return INT_MAX;

        int m = c;
        for (int i = 0; i < n.size(); ++i)
            m += n[i] * p[i];

        for (auto& x : s)
        {
            if (c + x.back() >= m)
                continue;

            for (int i = 0; i < n.size(); ++i)
                n[i] -= x[i];

            m = min(m, dfs(p, s, n, c + x.back()));

            for (int i = 0; i < n.size(); ++i)
                n[i] += x[i];
        }

        return m;
    }

public:
    int shoppingOffers(vector<int>& price, vector<vector<int>>& special, vector<int>& needs) {
        return dfs(price, special, needs, 0);
    }
};`.split("\n"),
    trace({price, special, needs}) {
        const {show, finish} = playback();
        const offers = JSON.parse(special), n = needs.slice();
        if (n.length !== price.length || offers.some(x => x.length !== n.length+1 || !x.slice(0,-1).some(v => v > 0)))
            throw Error("Each bundle must contain items and a price.");
        function dfs(c, depth) {
            let m, offer;
            const snap = () => ({price, n: n.slice(), c, m, offer, depth});
            if (n.some(x => x < 0)) {
                show("REJECT", "A negative quantity means oversupply.", snap);
                return 2147483647;
            }
            m = c;
            for (let i = 0; i < n.length; ++i) m += n[i] * price[i];
            show("BOUND", "Buying the remainder gives a total of " + m + ".", snap);
            for (const x of offers) {
                offer = x;
                if (c + x.at(-1) >= m) {
                    show("PRUNE", "The bundle alone would reach the bound.", snap);
                    continue;
                }
                for (let i = 0; i < n.length; ++i) n[i] -= x[i];
                show("TRY", "Subtract the bundle before descending.", snap);
                m = Math.min(m, dfs(c + x.at(-1), depth+1));
                for (let i = 0; i < n.length; ++i) n[i] += x[i];
                show("RESTORE", "Restore quantities · keep the cheaper total.", snap);
            }
            return m;
        }
        const m = dfs(0, 0);
        return finish(m, "Minimum cost · " + m, () => ({price, n, m, c: 0, depth: 0}));
    }
};
