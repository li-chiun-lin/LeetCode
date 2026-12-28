import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({s,p,hist,left,right,result,phase,note}) {
    const svg=createAtelierCanvas(920,470,note);
    const done=phase==="COMPLETE",match=phase==="MATCH";
    drawAtelierHeader(svg,{title:"438. Find All Anagrams in a String",badgeText:phase,
        badgeTone:done||match?"emerald":phase==="RESTORE"?"crimson":"brass"});
    drawCard(svg,24,71,872,177);
    const w=Math.min(57,785/(s.length+1)),x=i=>460+(i-s.length/2)*w;
    [...s].forEach((c,i)=>{
        const inWindow=i>=left&&i<right;
        const tone=result.includes(i)?TONES.emerald:inWindow?TONES.teal:i===right?TONES.brass:TONES.neutral;
        drawPill(svg,x(i),149,w-4,34,c,{...tone,fontSize:17});
        drawPill(svg,x(i),214,w-3,22,i,result.includes(i)?TONES.emerald:TONES.neutral);
    });
    for(const i of new Set([left,right])) {
        drawPill(svg,x(i),95,38,24,i===right&&i===left?"L/R":i===left?"L":"R",TONES.indigo);
        drawArrowSegment(svg,[x(i),109],[x(i),129],P.indigo);
    }
    if(right>left)svg.appendChild(svgEl("path",{d:"M"+(x(left)-w*.44)+" 172 v12 H"+(x(right-1)+w*.44)+" v-12",
        stroke:match?P.emerald:P.teal,"stroke-width":2,fill:"none"}));
    drawCard(svg,24,262,872,111);
    const letters=[...new Set(p)].sort(),pitch=Math.min(73,770/letters.length);
    drawPill(svg,460,287,614,26,"Remaining copies needed for "+p+"    |    R is excluded",TONES.indigo);
    letters.forEach((c,i)=>drawPill(svg,460+(i-(letters.length-1)/2)*pitch,335,pitch-4,30,
        c+" "+hist[c],hist[c]?TONES.brass:TONES.teal));
    drawPill(svg,460,404,790,29,"Matched starts   [ "+result.join(", ")+" ]",TONES.emerald);
    drawPill(svg,460,443,850,33,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 438,
    title: "438. Find All Anagrams in a String \u2014 Character budget",
    subtitle: "Slide a half-open window using the remaining pattern counts in $O(n+m)$ time and $O(1)$ auxiliary space.",
    stageOnly: true,
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "cbaebabacd" },
        { "key": "p", "label": "p", "type": "text", "placeholder": "abc" }],
    presets: [{ "name": "Example 1", "input": { "s": "cbaebabacd", "p": "abc" } },
        { "name": "Example 2", "input": { "s": "abab", "p": "ab" } },
        { "name": "Example 3", "input": { "s": "abc", "p": "z" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        const p=word(3);
        return {s:word(3)+p+"d"+[...p].reverse().join("")+word(3),p};
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<int> findAnagrams(string s, string p) {",
        "        vector<int> hist(26);",
        "        vector<int> result;",
        "        int len = p.size();",
        "",
        "        // Each count is the number of copies still needed inside [left, right).",
        "        for (char c : p)",
        "            ++ hist[c - 'a'];",
        "",
        "        int left = 0;",
        "        int right = 0;",
        "",
        "        while (right < s.size())",
        "        {",
        "            if (hist[s[right] - 'a'])",
        "            {",
        "                -- hist[s[right] - 'a'];",
        "                ++ right;",
        "            }",
        "            else",
        "            {",
        "                if (right - left == p.size())",
        "                    result.push_back(left);",
        "",
        "                ++ hist[s[left] - 'a'];",
        "                ++ left;",
        "            }",
        "        }",
        "",
        "        if (right - left == p.size())",
        "            result.push_back(left);",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({s,p}) {
        if(typeof s!=="string"||!/^[a-z]{1,24}$/.test(s))throw Error("s needs 1 to 24 lowercase English letters.");
        if(typeof p!=="string"||!/^[a-z]{1,16}$/.test(p))throw Error("p needs 1 to 16 lowercase English letters.");
        const steps=[],hist={},result=[];
        for(const c of p)hist[c]=(hist[c]||0)+1;
        let left=0,right=0;
        function frame(phase,note) {
            const snap={s,p,left,right,hist:{...hist},result:[...result],phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function checkWindow() {
            if(right-left!==p.length)return;
            result.push(left);
            frame("MATCH","All pattern counts are exhausted. Save start "+left+".");
        }
        frame("PATTERN","L includes the first character. R points to the next character to try.");
        while(right<s.length) {
            const c=s[right];
            if(hist[c]) {
                hist[c]--;
                right++;
                frame("TAKE","Consume one "+c+" and advance R.");
            } else {
                checkWindow();
                const released=s[left++];
                hist[released]=(hist[released]||0)+1;
                frame("RESTORE","No "+c+" available. Restore "+released+" and retry the same R.");
            }
        }
        checkWindow();
        frame("COMPLETE","Return "+result.length+" starting indices marked in green.");
        steps.at(-1).result=result;
        return steps;
    }
};
