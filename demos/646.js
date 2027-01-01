import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random()*n);

function playback(title) {
    const steps = [];
    let truncated = false;

    function show(phase, note, state) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(state());
        steps.push({title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const body = svgEl("g");
                let y = 70;
                function pill(x, cy, w, value, tone = "neutral", h = 34) {
                    const limit = Math.max(2, Math.floor((w - 14) / 5.2));
                    const s = String(value);
                    const label = s.length > limit ? s.slice(0, limit - 1) + "…" : s;
                    drawPill(body, x, cy, w, h, label, {...TONES[tone], fontSize: 16, fontFamily: FONT_MONO});
                }
                function line(x1, y1, x2, y2, tone = "neutral") {
                    body.appendChild(svgEl("line", {x1,y1,x2,y2,stroke:TONES[tone].border,"stroke-width":2}));
                }
                function row(label, values, color = () => "neutral") {
                    pill(width/2, y+14, Math.min(width-40, 290), label, "indigo", 28);
                    y += 38;
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width-32) / Math.min(180, Math.max(42, ...cells.map(v => 22 + String(v).length*10)))));
                    cells.forEach((v,i) => {
                        const count = Math.min(cols, cells.length - i + i%cols);
                        const pitch = Math.min(300, (width-32)/count);
                        pill(width/2 + (i%cols - (count-1)/2)*pitch, y+18+42*Math.floor(i/cols), pitch-5, v, color(i));
                    });
                    y += 42*Math.ceil(cells.length/cols)+10;
                }
                plot(snapshot, {width, mobile, row, pill, line, advance(d) { y += d; }, get top() { return y; }});
                const done = phase === "COMPLETE";
                const svg = createAtelierCanvas(width, y+70, note);
                drawAtelierHeader(svg, {title, width, badgeText:phase, badgeTone:done?"emerald":"brass"});
                svg.appendChild(body);
                drawPill(svg, width/2, y+26, width-32, 44, note, {...(done?TONES.emerald:TONES.teal),fontSize:16});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }

    function finish(result, note, state) {
        show("COMPLETE", note, state);
        Object.assign(steps.at(-1), {result, computationComplete:true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function plot({a,dp,i,j},{row,width,pill,line,advance,top}) {
    const min = Math.min(...a.map(p=>p[0])), max = Math.max(...a.map(p=>p[1]));
    const x = v => 48+(width-96)*(v-min)/(max-min);
    const color = k => k===i?"teal":k===j?"brass":"neutral";
    const start = Math.max(0,(j||0)-7);
    a.slice(start,start+8).forEach(([l,r],k)=>{
        const y=top+22+k*44, tone=color(start+k);
        line(28,y,width-28,y);
        line(x(l),y,x(r),y,tone);
        pill((x(l)+x(r))/2,y,Math.max(72,x(r)-x(l)),l+"…"+r,tone);
    });
    advance(Math.min(a.length,8)*44+12);
    row("Best ending here",dp.slice(start,start+8),k=>color(start+k));
}

const solve = ({pairs}, {show,finish})=>{
    const a = JSON.parse(pairs).sort(([x,y],[u,v])=>x-u||y-v);
    const dp = a.map(()=>1);
    const state = (i,j) => () => ({a,dp,i,j});
    show("SORT","Every interval starts a chain of length one.",state());
    for (let i=0; i<a.length; ++i) {
        for (let j=i+1; j<a.length; ++j) {
            const ok = a[i][1]<a[j][0];
            if (ok) dp[j]=Math.max(dp[j],dp[i]+1);
            show(ok?"EXTEND":"BLOCKED",a[i][1]+(ok?" < ":" ≥ ")+a[j][0]+"   ·   dp["+j+"] = "+dp[j],state(i,j));
        }
    }
    const best = Math.max(0,...dp);
    return finish(best,"Longest chain · "+best,state());
};

export default {
    id: 646,
    title: "646. Maximum Length of Pair Chain",
    subtitle: "Sort pairs lexicographically and extend earlier chains across strict gaps.",
    stageOnly: true,
    fields: [
        {"key":"pairs","label":"Pairs as JSON","type":"text","placeholder":"[[1,2],[2,3],[3,4]]"}
    ],
    presets: [
        {"name":"Touching","input":{"pairs":"[[1,2],[2,3],[3,4]]"}},
        {"name":"Unsorted","input":{"pairs":"[[7,8],[-3,0],[1,6],[2,4],[5,6]]"}},
        {"name":"Single","input":{"pairs":"[[-5,-1]]"}}
    ],
    randomInput: ()=>({pairs:JSON.stringify(Array.from({length:6},()=>{
        const a=roll(18)-9;
        return [a,a+1+roll(5)];
    }))}),
    code: `class Solution {
public:
    int findLongestChain(vector<vector<int>>& pairs) {
        int n = pairs.size();
        vector<int> dp(n, 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(pairs), end(pairs));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                if (pairs[i][1] < pairs[j][0])
                    dp[j] = max(dp[j], dp[i] + 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        return *max_element(begin(dp), dp.end());
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("646. Maximum Length of Pair Chain"));
    }
};
