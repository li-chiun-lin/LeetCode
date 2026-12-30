import { PALETTE as P, TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, svgEl, drawArrowhead } from "../site/atelier_svg.js";

function renderSvg({ stones, dp, s, next, k, route, phase, note }) {
    const svg = createAtelierCanvas(920, 456, note);
    drawAtelierHeader(svg, { title: "403. Frog Jump", subtitle: "Stones in river order",
        badgeText: phase, badgeTone: phase==="COMPLETE"?"emerald":phase==="WATER"?"crimson":"teal" });
    const label = (x,y,t,fill=P.text) => svg.appendChild(svgEl("text",
        {x,y,fill,"font-size":Math.min(13,78/Math.max(1,String(t).length)),"font-family":FONT_MONO,"text-anchor":"middle"},t));
    const dx = 770/(stones.length-1), x = v => 65 + stones.indexOf(v)*dx;
    drawCard(svg,22,163,876,75,P.tealBg,1,P.tealBg);
    drawCard(svg,22,252,876,112);
    label(460,278,"Next jump lengths stored at each stone",P.textMuted);
    stones.forEach(v => {
        const cx=x(v), active=v===s || v===next;
        svg.appendChild(svgEl("ellipse",{cx,cy:184,rx:Math.min(41,dx*.45),ry:24,
            fill:active?P.brassBg:P.card,stroke:active?P.brass:P.borderStrong,"stroke-width":2}));
        label(cx,189,v);
        const options = dp[v] || [];
        for(let j=0;j<options.length;j+=3)
            label(cx,303+17*j/3, options.slice(j,j+3).join(" "),v===next?P.brassBright:P.tealBright);
    });
    function leap(a,b,color) {
        const start=x(a), end=stones.includes(b)?x(b):Math.min(893,x(stones.findLast(v=>v<b))+dx/2);
        const peak=142-Math.min(98,(end-start)*.35);
        svg.appendChild(svgEl("path",{d:"M "+start+" 157 Q "+(start+end)/2+" "+peak+" "+end+" 157",
            fill:"none",stroke:color,"stroke-width":2.5}));
        drawArrowhead(svg,[(start+end)/2,peak],[end,157],color);
    }
    for(let j=1;j<route.length;j++) leap(route[j-1],route[j],P.emerald);
    if (k && phase!=="COMPLETE") leap(s,next,stones.includes(next)?P.brass:P.crimson);
    drawPill(svg,460,409,866,43,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 403,
    title: "403. Frog Jump \u2014 Jump propagation",
    subtitle: "Propagate possible jump lengths through ordered sets in $O(n^2 \\log n)$ time and $O(n^2)$ space.",
    stageOnly: true,
    fields: [{ "key": "stones", "label": "stones", "type": "array", "placeholder": "0, 1, 3, 5, 6, 8, 12, 17" }],
    presets: [{ "name": "Example 1", "input": { "stones": [0, 1, 3, 5, 6, 8, 12, 17] } },
        { "name": "Example 2", "input": { "stones": [0, 1, 2, 3, 4, 8, 9, 11] } },
        { "name": "Example 3", "input": { "stones": [0, 1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { stones: [0, 1, 2 + r(2), 4 + r(2), 6 + r(3)] };
    },
    code: [
        "class Solution {",
        "public:",
        "    bool canCross(vector<int>& stones) {",
        "        map<int, set<int>> dp;",
        "        dp[0].insert(1);",
        "",
        "        // Only real stones can launch another jump, even if dp contains other positions.",
        "        for (int s : stones)",
        "        {",
        "            for (int k : dp[s])",
        "            {",
        "                int next = s + k;",
        "",
        "                if (next == stones.back())",
        "                    return true;",
        "",
        "                for (int j = -1; j <= 1; ++j)",
        "                    if (k + j)",
        "                        dp[next].insert(k + j);",
        "            }",
        "        }",
        "",
        "        return false;",
        "    }",
        "};"
    ],
    trace({ stones }) {
        if (!Array.isArray(stones) || stones.length < 2 || stones.length > 14 || stones[0] !== 0 ||
            stones.some((v,i)=>!Number.isInteger(v) || v>2147483647 || (i>0 && v<=stones[i-1])))
            throw Error("stones must contain 2 to 14 increasing integers from 0 to 2147483647, starting at 0.");
        const dp = {0:new Set([1])}, steps = [], paths = new Map([["0:1",[0]]]);
        function record(phase,note,s=0,k=0,route=[]) {
            const snapshot = Object.fromEntries(stones.map(v=>[v,[...(dp[v]||[])].sort((a,b)=>a-b)]));
            const snap = {stones, dp:snapshot, s, next:s+k, k, route, phase, note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){ host.appendChild(renderSvg(snap)); }}]});
        }
        record("SEED","Only a jump of length 1 is allowed from stone 0.");
        for (const s of stones) {
            for (const k of [...(dp[s]||[])].sort((a,b)=>a-b)) {
                const next = s+k, route = [...paths.get(s+":"+k),next];
                if (next === stones.at(-1)) {
                    record("COMPLETE","Return true. The highlighted jumps reach "+next+".",s,k,route);
                    steps.at(-1).result=true;
                    steps.at(-1).computationComplete=true;
                    return steps;
                }
                for (let j=-1;j<=1;j++) if (k+j) {
                    (dp[next] ??= new Set()).add(k+j);
                    paths.set(next+":"+(k+j),route);
                }
                const hit=stones.includes(next);
                record(hit?"LAND":"WATER",s+" + "+k+" = "+next+
                    (hit?". Store positive lengths k-1, k and k+1.":". No stone can launch a jump here."),s,k);
            }
        }
        record("COMPLETE","Return false. No reachable jump lands on the last stone.");
        steps.at(-1).result=false;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
