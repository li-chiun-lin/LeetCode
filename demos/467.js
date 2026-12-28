import {TONES, PALETTE as P, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl} from "../site/atelier_svg.js";

function renderSvg({p,i,len,longest,note,phase}) {
    const svg=createAtelierCanvas(920,485,note);
    drawAtelierHeader(svg,{title:"467. Unique Substrings in Wraparound String",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const stride=Math.min(54,850/p.length), x=k=>460+(k-(p.length-1)/2)*stride;
    [...p].forEach((c,k)=>drawPill(svg,x(k),116,stride-3,36,c,k===i?TONES.brass:k<=i&&k>i-len?TONES.teal:TONES.neutral));
    svg.appendChild(svgEl("path",{d:"M"+(x(i-len+1)-12)+" 140 v10 h"+((len-1)*stride+24)+" v-10",stroke:P.teal,fill:"none","stroke-width":3}));
    drawPill(svg,460,188,450,30,"Longest suffix by final letter",TONES.indigo);
    longest.forEach((v,k)=>{
        const cx=47.5+k*33, h=125*v/Math.max(...longest), fill=k===p.charCodeAt(i)-97?P.brass:P.teal;
        svg.appendChild(svgEl("rect",{x:cx-11,y:369-h,width:22,height:h,rx:4,fill}));
        for(const [y,t] of [[360-h,v],[390,String.fromCharCode(97+k)]])
            svg.appendChild(svgEl("text",{x:cx,y,fill,"text-anchor":"middle"},t));
    });
    drawPill(svg,460,439,810,38,note,phase==="COMPLETE"?TONES.emerald:TONES.teal);
    return svg;
}

export default {
    id: 467,
    title: "467. Unique Substrings in Wraparound String \u2014 Wraparound suffixes",
    subtitle: "Sum the longest cyclic suffix per ending letter in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "p", "label": "p", "type": "text", "placeholder": "zab" }],
    presets: [{ "name": "Example 1", "input": { "p": "zab" } },
        { "name": "Example 2", "input": { "p": "cac" } },
        { "name": "Example 3", "input": { "p": "a" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { p: "zab" + word(7) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int findSubstringInWraproundString(string p) {",
        "        // All shorter cyclic suffixes with the same last letter are already included.",
        "        vector<int> longest(26);",
        "        int n = p.size();",
        "        int len = 1;",
        "",
        "        longest[p[0] - 'a'] = 1;",
        "",
        "        for (int i = 1; i < n; ++i)",
        "        {",
        "            if ((p[i - 1] - 'a' + 1) % 26 + 'a' == p[i])",
        "                ++ len;",
        "            else",
        "                len = 1;",
        "",
        "            longest[p[i] - 'a'] = max(longest[p[i] - 'a'], len);",
        "        }",
        "",
        "        return accumulate(begin(longest), end(longest), 0);",
        "    }",
        "};"
    ],
    trace({p}) {
        if(typeof p!=="string"||!/^[a-z]{1,26}$/.test(p))throw Error("p must contain 1 to 26 lowercase English letters.");
        const longest=Array(26).fill(0),steps=[];
        let len=1;
        function show(i,phase,note) {
            const snap={p,i,phase,note,len,longest:longest.slice()};
            steps.push({title:phase+" at "+p[i],note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<p.length;i++) {
            const k=p.charCodeAt(i)-97;
            if(i)len=(p.charCodeAt(i-1)-96)%26===k?len+1:1;
            const old=longest[k];
            longest[k]=Math.max(old,len);
            show(i,!i?"START":len===1?"RESET":"EXTEND","len = "+len+"     longest["+p[i]+"] = max("+old+", "+len+") = "+longest[k]);
        }
        const result=longest.reduce((a,b)=>a+b);
        show(p.length-1,"COMPLETE","Sum all 26 heights to count "+result+" distinct substrings.");
        steps.at(-1).result=result;
        return steps;
    }
};
