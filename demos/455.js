import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment,
    createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({g,s,i,j,pairs,phase,note}) {
    const svg=createAtelierCanvas(920,417,note);
    drawAtelierHeader(svg,{title:"455. Assign Cookies",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="SKIP"?"crimson":"teal"});
    drawCard(svg,24,74,872,250);
    drawPill(svg,460,100,336,25,"Children   /   minimum acceptable size",TONES.indigo);
    drawPill(svg,460,298,282,24,"Cookies   /   available size",TONES.brass);
    const x=(a,t)=>460+(t-(a.length-1)/2)*Math.min(100,830/a.length);
    g.forEach((v,t)=>drawPill(svg,x(g,t),146,78,34,v,t===i?TONES.brass:t<pairs.length?TONES.emerald:TONES.neutral));
    s.forEach((v,t)=>{
        const cx=x(s,t);
        svg.appendChild(svgEl("circle",{cx,cy:242,r:30,fill:P.brassBg,stroke:t===j?P.brass:P.borderStrong,"stroke-width":2}));
        drawPill(svg,cx,242,60,25,v,t===j?TONES.brass:TONES.neutral);
    });
    if(!s.length)drawPill(svg,460,242,212,30,"No cookies",TONES.neutral);
    pairs.forEach((cookie,child)=>drawArrowSegment(svg,[x(s,cookie),211],[x(g,child),165],P.emerald));
    if(phase==="SKIP")drawArrowSegment(svg,[x(s,j),211],[x(g,i),165],P.crimson,{dashed:"4 3"});
    drawPill(svg,460,368,852,43,note+"   |   Content children = "+pairs.length,
        {...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 455,
    title: "455. Assign Cookies \u2014 Greedy matching",
    subtitle: "Match sorted demands and cookie sizes in $O(n \\log n + m \\log m)$ time with $O(\\log(n+m))$ stack space.",
    stageOnly: true,
    fields: [{ "key": "g", "label": "g", "type": "array", "placeholder": "1, 2, 3" },
        { "key": "s", "label": "s", "type": "array", "placeholder": "1, 1" }],
    presets: [{ "name": "Example 1", "input": { "g": [1, 2, 3], "s": [1, 1] } },
        { "name": "Example 2", "input": { "g": [1, 2], "s": [1, 2, 3] } },
        { "name": "Example 3", "input": { "g": [1], "s": [] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { g: values(5), s: values(4) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int findContentChildren(vector<int>& g, vector<int>& s) {",
        "        int i = 0;",
        "        int j = 0;",
        "        int n = g.size();",
        "        int m = s.size();",
        "",
        "        // In sorted order a rejected cookie cannot satisfy any later child.",
        "        sort(g.begin(), g.end());",
        "        sort(s.begin(), s.end());",
        "",
        "        while (i < n && j < m)",
        "        {",
        "            if (s[j] >= g[i])",
        "                ++ i;",
        "",
        "            ++ j;",
        "        }",
        "",
        "        return i;",
        "    }",
        "};"
    ],
    trace({g,s}) {
        for(const [key,a] of Object.entries({g,s})) {
            if(!Array.isArray(a)||a.length>10||(key==="g"&&!a.length)||a.some(v=>!Number.isInteger(v)||v<1||v>2147483647))
                throw Error(key+" needs "+(key==="g"?"1":"0")+" to 10 positive integers up to 2147483647.");
        }
        g=g.slice().sort((a,b)=>a-b);
        s=s.slice().sort((a,b)=>a-b);
        const steps=[],pairs=[];
        function frame(phase,note,i=-1,j=-1) {
            const snap={g,s,i,j,phase,note,pairs:pairs.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame("SORT","Start with the smallest demand and cookie.");
        let i=0,j=0;
        while(i<g.length&&j<s.length) {
            if(s[j]>=g[i]) {
                pairs.push(j);
                frame("ASSIGN",s[j]+" >= "+g[i]+". Advance both pointers.",i,j);
                i++;
            } else frame("SKIP",s[j]+" < "+g[i]+". Only advance the cookie pointer.",i,j);
            j++;
        }
        frame("COMPLETE","Return "+i+" successful matches.");
        steps.at(-1).result=i;
        return steps;
    }
};
