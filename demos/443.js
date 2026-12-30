import { PALETTE as P, TONES, drawAtelierHeader, drawPill, drawCard, drawArrowSegment,
    createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({original,chars,write,start,end,phase,note}) {
    const svg=createAtelierCanvas(920,400,note);
    const done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"443. String Compression",badgeText:phase,badgeTone:done?"emerald":"brass"});
    drawCard(svg,22,71,876,243);
    const w=Math.min(52,785/(chars.length+1)),x=i=>460+(i-chars.length/2)*w;
    original.forEach((c,i)=>{
        drawPill(svg,x(i),140,w-3,32,c,i>=start&&i<end?TONES.brass:TONES.neutral);
        drawPill(svg,x(i),239,w-3,32,chars[i],i<write?TONES.teal:TONES.neutral);
    });
    const left=x(start)-w*.44,right=x(end-1)+w*.44;
    svg.appendChild(svgEl("path",{d:"M"+left+" 163 v10 H"+right+" v-10",fill:"none",stroke:P.brass,"stroke-width":2}));
    drawPill(svg,460,198,242,23,"Run length = "+(end-start),TONES.brass);
    drawPill(svg,x(end),94,70,23,"read "+end,TONES.indigo);
    drawArrowSegment(svg,[x(end),107],[x(end),121],P.indigo);
    drawPill(svg,x(write),292,82,24,"write "+write,TONES.teal);
    drawArrowSegment(svg,[x(write),278],[x(write),257],P.teal);
    drawPill(svg,460,356,855,42,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

function compress(input,byBoundary) {
    if(typeof input.chars!=="string"||!/^[ -~]{1,24}$/.test(input.chars))
        throw Error("chars must be a string of 1 to 24 printable ASCII characters.");
    const original=[...input.chars],chars=original.slice(),steps=[];
    let write=0,start=0,end=0;
    function frame(phase,note) {
        const snap={original,chars:chars.slice(),write,start,end,phase,note};
        steps.push({title:phase,note,views:[{type:"custom",frameless:true,
            render(host){host.appendChild(renderSvg(snap));}}]});
    }
    function flush(run,len,stop) {
        start=stop-len;
        end=stop;
        frame("READ","The run ends before index "+end+". The compressed prefix occupies "+write+" cells.");
        chars[write++]=run;
        if(len>1)for(const d of String(len))chars[write++]=d;
        frame("WRITE",len>1?"Write the character and each digit of "+len+".":"Singletons need no count.");
    }
    if(byBoundary) {
        let len=1;
        for(let i=1;i<chars.length;i++) {
            if(chars[i-1]===chars[i])len++;
            else {
                flush(chars[i-1],len,i);
                len=1;
            }
        }
        flush(chars.at(-1),len,chars.length);
    } else {
        let i=0;
        while(i<chars.length) {
            const run=chars[i];
            let len=0;
            while(i<chars.length&&chars[i]===run){len++;i++;}
            flush(run,len,i);
        }
    }
    frame("COMPLETE","Return "+write+". Compressed prefix: "+chars.slice(0,write).join(""));
    steps.at(-1).prefix=chars.slice(0,write);
    steps.at(-1).result={ k: write, chars: chars.slice(0,write) };
    steps.at(-1).computationComplete=true;
    return steps;
}

export default {
    id: 443,
    title: "443. String Compression \u2014 Run scan",
    subtitle: "Compress runs in place in $O(n)$ time with $O(\\log(n+1))$ temporary digit storage.",
    stageOnly: true,
    fields: [{ "key": "chars", "label": "chars", "type": "text", "placeholder": "aabbccc" }],
    presets: [{ "name": "Example 1", "input": { "chars": "aabbccc" } },
        { "name": "Example 2", "input": { "chars": "a" } },
        { "name": "Example 3", "input": { "chars": "abbbbbbbbbbbb" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { chars: "a".repeat(1 + r(12)) + "b".repeat(1 + r(5)) + "c" };
    },
    approaches: [{ name: "Run scan",
            subtitle: "Consume each run before writing it in $O(n)$ time with $O(\\log(n+1))$ temporary space.",
            code: [
                "class Solution {",
                "public:",
                "    int compress(vector<char>& chars) {",
                "        int n = chars.size();",
                "        int i = 0;",
                "        int write = 0;",
                "        int len = 0;",
                "        char run = 0;",
                "",
                "        // Consume the entire run before overwriting any of its characters.",
                "        while (i < n)",
                "        {",
                "            run = chars[i];",
                "            len = 0;",
                "",
                "            while (i < n && chars[i] == run)",
                "            {",
                "                ++ len;",
                "                ++ i;",
                "            }",
                "",
                "            chars[write ++] = run;",
                "",
                "            if (len > 1)",
                "            {",
                "                for (char d : to_string(len))",
                "                    chars[write ++] = d;",
                "            }",
                "        }",
                "",
                "        return write;",
                "    }",
                "};"
            ],
            trace(input) { return compress(input,false); } }, { name: "Boundary flush",
            subtitle: "Flush at each character change and once at the end in $O(n)$ time with $O(\\log(n+1))$ temporary space.",
            code: [
                "class Solution {",
                "public:",
                "    int compress(vector<char>& chars) {",
                "        int n = chars.size();",
                "        int write = 0;",
                "        int len = 1;",
                "",
                "        // A change flushes the previous run. The final run needs its own flush.",
                "        for (int i = 1; i < n; ++i)",
                "        {",
                "            if (chars[i - 1] == chars[i])",
                "                ++ len;",
                "            else",
                "            {",
                "                chars[write ++] = chars[i - 1];",
                "",
                "                if (len > 1)",
                "                    for (char d : to_string(len))",
                "                        chars[write ++] = d;",
                "",
                "                len = 1;",
                "            }",
                "        }",
                "",
                "        chars[write ++] = chars[n - 1];",
                "",
                "        if (len > 1)",
                "            for (char d : to_string(len))",
                "                chars[write ++] = d;",
                "",
                "        return write;",
                "    }",
                "};"
            ],
            trace(input) { return compress(input,true); } }]
};
