import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({n,k,current,levels,phase,note,trail}) {
    const svg=createAtelierCanvas(920,559,note);
    const done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"440. K-th Smallest in Lexicographical Order",badgeText:phase,
        badgeTone:done?"emerald":phase==="SKIP"?"indigo":"brass"});
    drawCard(svg,23,72,454,392);
    drawCard(svg,495,72,402,392);
    drawPill(svg,250,103,352,27,"Decimal prefix tree    |    n = "+n,TONES.indigo);
    const parent=Math.floor(current/10),sibling=(current%10!==9&&current<n)?current+1:null;
    function bubble(cx,cy,value,tone) {
        svg.appendChild(svgEl("ellipse",{cx,cy,rx:67,ry:26,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:cx,y:cy+5,fill:tone.fg,"font-size":14,"text-anchor":"middle"},value));
    }
    bubble(251,157,parent||"root",TONES.neutral);
    bubble(145,247,current,done?TONES.emerald:TONES.brass);
    if(sibling!==null)bubble(355,247,sibling,phase==="SKIP"?TONES.indigo:TONES.neutral);
    drawArrowSegment(svg,[225,183],[166,220],P.brass);
    if(sibling!==null)drawArrowSegment(svg,[277,183],[334,220],P.indigo);
    if(current*10<=n) {
        bubble(145,337,current*10,phase==="DESCEND"?TONES.teal:TONES.neutral);
        drawArrowSegment(svg,[145,274],[145,310],P.teal);
        const last=Math.min(n,current*10+9);
        if(last>current*10) {
            bubble(355,337,last,TONES.neutral);
            drawArrowSegment(svg,[191,268],[316,315],P.borderStrong);
        }
    }
    drawPill(svg,250,399,400,27,"Recent prefixes   "+trail.slice(-5).join(" / "),TONES.neutral);
    drawPill(svg,250,437,375,27,"Remaining rank steps = "+k,TONES.brass);
    drawPill(svg,696,103,337,27,"Inclusive ranges under "+current,TONES.teal);
    levels.forEach(([start,stop],i)=>{
        const cy=142+29*i;
        drawPill(svg,653,cy,258,24,start+" .. "+(stop-1),TONES.neutral);
        drawPill(svg,835,cy,91,24,"+"+(stop-start),TONES.teal);
    });
    if(!done)drawPill(svg,696,436,326,28,"Subtree size = "+levels.reduce((v,[a,b])=>v+b-a,0),TONES.indigo);
    else drawPill(svg,696,436,326,28,"Selected prefix = "+current,TONES.emerald);
    drawPill(svg,460,512,850,43,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 440,
    title: "440. K-th Smallest in Lexicographical Order \u2014 Decimal prefix traversal",
    subtitle: "Count decimal prefix subtrees to skip or descend in $O(\\log^2(n+1))$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "n", "label": "n", "type": "number", "placeholder": "13" },
        { "key": "k", "label": "k", "type": "number", "placeholder": "2" }],
    presets: [{ "name": "Example 1", "input": { "n": 13, "k": 2 } },
        { "name": "Example 2", "input": { "n": 100, "k": 10 } },
        { "name": "Example 3", "input": { "n": 1, "k": 1 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { n: 100 + r(100), k: 12 + r(89) };
    },
    code: [
        "class Solution {",
        "    // Helper function to count how many numbers exist in the lexicographical range [prefix, nextPrefix)",
        "    int countPrefix(long long n, long long prefix, long long nextPrefix) {",
        "        int count = 0;",
        "",
        "        // Multiplying both endpoints by ten visits the next level of this subtree.",
        "        while (prefix <= n) {",
        "            // At each level, count numbers between 'prefix' and 'nextPrefix', but cap at 'n + 1'",
        "            count += min(n + 1, nextPrefix) - prefix;",
        "            prefix *= 10;",
        "            nextPrefix *= 10;",
        "        }",
        "",
        "        return count;",
        "    }",
        "",
        "public:",
        "    int findKthNumber(int n, int k) {",
        "        int current = 1; // Start from 1, the smallest number in lex order",
        "        --k;             // We've already \"used\" 1, so look for the remaining k-1 steps",
        "",
        "        while (k > 0) {",
        "            int count = countPrefix(n, current, current + 1);",
        "",
        "            if (count <= k) {",
        "                // The k-th number is not in the subtree rooted at 'current'",
        "                // Skip the entire subtree and go to the next prefix",
        "                ++current;",
        "                k -= count;",
        "            } else {",
        "                // The k-th number is in the subtree rooted at 'current'",
        "                // Go one level deeper (add a 0 digit to the end)",
        "                current *= 10;",
        "                --k;  // We include 'current' itself",
        "            }",
        "        }",
        "",
        "        return current;",
        "    }",
        "};"
    ],
    trace({n,k}) {
        if(!Number.isInteger(n)||n<1||n>1e9)throw Error("n must be an integer between 1 and 1000000000.");
        if(!Number.isInteger(k)||k<1||k>n)throw Error("k is a one-based rank. Choose an integer from 1 to "+n+".");
        const rank=k,steps=[],trail=[1];
        let current=1,levels=[];
        --k;
        function frame(phase,note) {
            const snap={n,k,current,phase,note,levels:levels.slice(),trail:trail.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        while(k>0) {
            levels=[];
            let count=0,prefix=current,nextPrefix=current+1;
            while(prefix<=n) {
                const stop=Math.min(n+1,nextPrefix);
                count+=stop-prefix;
                levels.push([prefix,stop]);
                prefix*=10;
                nextPrefix*=10;
            }
            frame("COUNT","Prefix "+current+" covers "+count+" integers, including itself.");
            if(count<=k) {
                frame("SKIP","Skip "+count+" entries and advance to "+(current+1)+".");
                current++;
                k-=count;
            } else {
                frame("DESCEND","The answer lies below "+current+". Move one step to "+current*10+".");
                current*=10;
                --k;
            }
            trail.push(current);
        }
        // The selected prefix may still have descendants when the rank reaches zero.
        levels=[];
        for(let a=current,b=current+1;a<=n;a*=10,b*=10)
            levels.push([a,Math.min(n+1,b)]);
        frame("COMPLETE","Rank "+rank+" in dictionary order is "+current+".");
        steps.at(-1).result=current;
        return steps;
    }
};
