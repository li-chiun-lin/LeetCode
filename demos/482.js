import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({source,i,result,k,note,phase}) {
    const svg=createAtelierCanvas(920,400,note);
    drawAtelierHeader(svg,{title:"482. License Key Formatting",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const pitch=Math.min(48,840/Math.max(1,source.length)),pos=j=>460+(j-(source.length-1)/2)*pitch;
    [...source].forEach((c,j)=>drawPill(svg,pos(j),143,pitch-4,35,c,j===i?TONES.brass:c==="-"?TONES.neutral:TONES.indigo));
    if(i>=0)drawArrowSegment(svg,[pos(i),85],[pos(i),121],P.brass);
    drawPill(svg,460,196,490,29,phase==="CLEAN"?"Uppercase letters and digits":"Output buffer    k = "+k,TONES.indigo);
    const groups=result.split("-"),w=Math.min(32,825/Math.max(1,result.length+1));
    let x=460-result.length*w/2;
    groups.forEach((part,g)=>{
        if(g){drawPill(svg,x+w/2,254,w-2,25,"-",TONES.neutral);x+=w;}
        if(!part.length)return;
        const width=part.length*w;
        svg.appendChild(svgEl("path",{d:"M"+x+" 277 v8 h"+width+" v-8",stroke:P.teal,"stroke-width":2,fill:"none"}));
        for(const c of part){drawPill(svg,x+w/2,254,w-2,35,c,TONES.teal);x+=w;}
    });
    drawPill(svg,460,341,852,42,note,phase==="COMPLETE"?TONES.emerald:TONES.brass);
    return svg;
}

function formatting(s,k,backward) {
    if(typeof s!=="string"||!/^[a-zA-Z0-9-]{1,18}$/.test(s))throw Error("s needs 1 to 18 letters, digits or hyphens.");
    if(!Number.isInteger(k)||k<1||k>10000)throw Error("Group size k must be an integer from 1 to 10000.");
    const steps=[];
    let result="",clean="";
    function show(phase,source,i,note) {
        const snap={source,i,k,phase,note,result:phase==="CLEAN"?clean:result};
        steps.push({title:phase+" "+(i<0?"":i),note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
    }
    if(backward) {
        let j=0;
        for(let i=s.length-1;i>=0;--i) {
            if(s[i]==="-"){show("SKIP",s,i,"Ignore the separator without increasing j.");continue;}
            result+=s[i].toUpperCase();
            if(++j%k===0)result+="-";
            show("BACKWARD",s,i,"Read from the right. j = "+j+(j%k===0?". Close this group.":". Keep filling the group."));
        }
    } else {
        for(let i=0;i<s.length;i++) {
            if(s[i]!=="-")clean+=s[i].toUpperCase();
            show("CLEAN",s,i,s[i]==="-"?"Skip the hyphen.":"Append "+s[i].toUpperCase()+" to clean.");
        }
        const d=clean.length%k;
        for(let i=0;i<d;i++)result+=clean[i];
        if(result.length)result+="-";
        show("PREFIX",clean,d-1,"Leading length = "+clean.length+" % "+k+" = "+d+".");
        for(let i=0;i<clean.length-d;i++) {
            result+=clean[i+d];
            if(i%k===k-1)result+="-";
            show("GROUP",clean,i+d,"Copy clean["+(i+d)+"]"+(i%k===k-1?" and close the group.":"."));
        }
    }
    if(result.endsWith("-")) {
        result=result.slice(0,-1);
        show("TRIM",s,-1,"Remove the trailing separator.");
    }
    if(backward)result=[...result].reverse().join("");
    show("COMPLETE",s,-1,(backward?"Reverse the buffer. ":"")+"Return "+(result||"the empty string")+".");
    steps.at(-1).result=result;
    return steps;
}

export default {
    id: 482,
    title: "482. License Key Formatting \u2014 Leading remainder",
    subtitle: "Group uppercase characters from the right in $O(n)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "5F3Z-2e-9-w" },
        { "key": "k", "label": "k", "type": "number", "placeholder": "4" }],
    presets: [{ "name": "Example 1", "input": { "s": "5F3Z-2e-9-w", "k": 4 } },
        { "name": "Example 2", "input": { "s": "2-5g-3-J", "k": 2 } },
        { "name": "Example 3", "input": { "s": "---", "k": 3 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { s: word(4) + "-" + word(6), k: 1 + r(5) };
    },
    approaches: [{ name: "Leading remainder",
            subtitle: "Strip separators and use the remainder for the leading group in $O(n)$ time and space.",
            code: [
                "class Solution {",
                "public:",
                "    string licenseKeyFormatting(string s, int k) {",
                "        string result = \"\";",
                "        string clean = \"\";",
                "",
                "        // Count only key characters when computing the short first group.",
                "        for (char c : s)",
                "            if (isalnum(c))",
                "                clean.push_back(toupper(c));",
                "",
                "        int d = clean.size() % k;",
                "",
                "        for (int i = 0; i < d; ++i)",
                "            result.push_back(clean[i]);",
                "",
                "        if (result.size())",
                "            result.push_back('-');",
                "",
                "        int n = clean.size() - d;",
                "        for (int i = 0; i < n; ++i)",
                "        {",
                "            result.push_back(clean[i + d]);",
                "",
                "            if (i % k == k - 1)",
                "                result.push_back('-');",
                "        }",
                "",
                "        if (!result.empty() && result.back() == '-')",
                "            result.pop_back();",
                "",
                "        return result;",
                "    }",
                "};"
            ],
            trace({s,k}) { return formatting(s,k,false); } }, { name: "Reverse groups",
            subtitle: "Fill groups backward and reverse the buffer in $O(n)$ time and space.",
            code: [
                "class Solution {",
                "public:",
                "    string licenseKeyFormatting(string s, int k) {",
                "        string result = \"\";",
                "        int j = 0;",
                "",
                "        // Scanning backward makes each full group end at a multiple of k.",
                "        for (int i = s.size() - 1; i >= 0; --i)",
                "        {",
                "            if (s[i] == '-')",
                "                continue;",
                "",
                "            result.push_back(toupper(s[i]));",
                "",
                "            if (++ j % k == 0)",
                "                result.push_back('-');",
                "        }",
                "",
                "        if (result.size() && result.back() == '-')",
                "            result.pop_back();",
                "",
                "        reverse(begin(result), end(result));",
                "",
                "        return result;",
                "    }",
                "};"
            ],
            trace({s,k}) { return formatting(s,k,true); }
        }]
};
