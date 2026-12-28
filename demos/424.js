import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({s,k,left,right,counts,peak,best,phase,note}) {
    const svg=createAtelierCanvas(920,455,note),done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"424. Longest Repeating Character Replacement",
        badgeText:phase,badgeTone:done?"emerald":phase==="SHRINK"?"crimson":"brass"});
    drawCard(svg,24,72,872,147);
    const w=Math.min(61,810/s.length), x=i=>460+w*(i-(s.length-1)/2);
    const letters=[...new Set(s)].sort();
    const leader=letters.reduce((a,b)=>(counts[a]||0)>=(counts[b]||0)?a:b);
    [...s].forEach((c,i)=>{
        const active=i>=left&&i<=right;
        drawPill(svg,x(i),149,w-4,35,c,{...(active?(c===leader?TONES.teal:TONES.brass):TONES.neutral),fontSize:16});
    });
    const a=x(left)-w*.42,b=x(right)+w*.42;
    svg.appendChild(svgEl("path",{d:"M"+a+" 177 v10 H"+b+" v-10",fill:"none",stroke:P.tealBright,"stroke-width":2}));
    for(const index of new Set([left,right])) {
        drawPill(svg,x(index),94,36,23,left===right?"L/R":index===left?"L":"R",TONES.indigo);
        drawArrowSegment(svg,[x(index),107],[x(index),129],P.indigo);
    }
    drawCard(svg,24,236,545,140);
    const dx=Math.min(58,515/letters.length);
    letters.forEach((c,i)=>{
        const cx=296+dx*(i-(letters.length-1)/2),count=counts[c]||0;
        const h=66*count/peak;
        if(h)drawCard(svg,cx-dx*.32,332-h,dx*.64,h,P.teal,1,c===leader?P.teal:P.indigo,3);
        drawPill(svg,cx,353,dx-1,24,c+count,TONES.neutral);
    });
    drawCard(svg,587,236,309,140);
    drawPill(svg,741,264,266,26,"Historical peak = "+peak,TONES.teal);
    drawPill(svg,741,306,266,28,"Width - peak = "+(right-left+1-peak)+"    k = "+k,TONES.brass);
    drawPill(svg,741,348,266,27,"Best length = "+best,TONES.emerald);
    drawPill(svg,460,414,857,41,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 424,
    title: "424. Longest Repeating Character Replacement \u2014 Sliding window",
    subtitle: "Slide a window using a historical frequency bound in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "AABABBA" },
        { "key": "k", "label": "k", "type": "number", "placeholder": "1" }],
    presets: [{ "name": "Example 1", "input": { "s": "AABABBA", "k": 1 } },
        { "name": "Example 2", "input": { "s": "ABAB", "k": 2 } },
        { "name": "Example 3", "input": { "s": "ABC", "k": 0 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { s: "AAB"+word(8).toUpperCase()+"CC", k: 1+r(3) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int characterReplacement(string s, int k) {",
        "        vector<int> counts(26);",
        "        int left = 0;",
        "        int right = 0;",
        "        int n = s.size();",
        "        int peak = 0;",
        "        int best = 0;",
        "",
        "        // A historical peak can preserve a tie, but a new record needs a real witness.",
        "        while (right < n)",
        "        {",
        "            peak = max(peak, ++counts[s[right] - 'A']);",
        "",
        "            if (right - left + 1 - peak > k)",
        "                -- counts[s[left ++] - 'A'];",
        "",
        "            best = max(best, right - left + 1);",
        "            ++ right;",
        "        }",
        "",
        "        return best;",
        "    }",
        "};"
    ],
    trace({s,k}) {
        if(typeof s!=="string"||!/^[A-Z]{1,20}$/.test(s))
            throw Error("s must contain 1 to 20 uppercase English letters.");
        if(!Number.isInteger(k)||k<0||k>s.length)
            throw Error("k must be an integer between 0 and "+s.length+".");
        let left=0,peak=0,best=0,winner;
        const counts={},steps=[];
        function record(state,phase,note) {
            const snap={...state,phase,note,s,k};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let right=0;right<s.length;right++) {
            const c=s[right];
            counts[c]=(counts[c]||0)+1;
            peak=Math.max(peak,counts[c]);
            const shrink=right-left+1-peak>k;
            if(shrink) {
                record({left,right,peak,best,counts:{...counts}},"OVER LIMIT","Even the historical peak cannot cover this window.");
                counts[s[left++]]--;
            }
            const width=right-left+1;
            const state={left,right,peak,best:Math.max(best,width),counts:{...counts}};
            if(width>best)winner=state;
            best=state.best;
            record(state,shrink?"SHRINK":"EXTEND",shrink?
                "Advance left once. The peak is a bound and may exceed the current count.":
                "The window grows to "+width+". Gold letters are replacement candidates.");
        }
        record(winner,"COMPLETE","First longest window: "+s.slice(winner.left,winner.right+1)+". Return "+best+".");
        steps.at(-1).result=best;
        return steps;
    }
};
