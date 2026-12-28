import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawArrowSegment, drawPill, svgEl } from "../site/atelier_svg.js";

// Collapse chains shared by every candidate. A branch still records its actual bit.
function renderSvg({nums, size, path, x, best, pair, phase, note}) {
    const svg = createAtelierCanvas(920, 614, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {title:"421. Maximum XOR of Two Numbers in an Array",
        badgeText:phase, badgeTone:done?"emerald":phase==="INSERT"?"indigo":"brass"});
    drawCard(svg,24,70,590,455);
    drawCard(svg,632,70,264,455);
    const values = [...new Set(nums.slice(0,size))].sort((a,b)=>a-b);
    const edges = [];
    function branch(group, depth, prefix) {
        const lo = values.indexOf(group[0]), hi = lo+group.length-1;
        const cx = 44+550*((lo+hi+1)/2)/values.length, cy=110+depth*54;
        const mask = 31-Math.clz32(group[0]^group.at(-1));
        const onPath = path.startsWith(prefix);
        const color = onPath ? (done?P.emerald:P.brass) : P.borderStrong;
        if (mask<0) {
            drawPill(svg,cx,cy,Math.min(108,540/values.length),30,group[0],onPath?TONES.teal:TONES.neutral);
        } else {
            svg.appendChild(svgEl("circle",{cx,cy,r:16,fill:P.cardInner,stroke:color,"stroke-width":2}));
            svg.appendChild(svgEl("text",{x:cx,y:cy+4,fill:P.text,"font-size":12,"text-anchor":"middle"},"b"+mask));
            for (const bit of [0,1]) {
                const child = branch(group.filter(v=>((v>>>mask)&1)===bit),depth+1,prefix+bit);
                edges.push([[cx,cy+17],[child,cy+37],path.startsWith(prefix+bit)?color:P.borderStrong]);
            }
        }
        return cx;
    }
    branch(values,0,"");
    drawPill(svg,764,109,228,28,"Split bits only",TONES.indigo);
    drawPill(svg,764,152,228,27,"Left = 0     Right = 1",TONES.neutral);
    drawPill(svg,764,212,220,32,"x = "+x,TONES.brass);
    drawPill(svg,764,263,220,32,"Branches: "+(path||"root"),TONES.teal);
    drawPill(svg,764,367,212,28,"Best pair",TONES.neutral);
    drawPill(svg,764,409,246,32,pair.length?pair.join(" XOR "):"Pending",TONES.teal);
    drawPill(svg,764,464,212,36,"Best = "+best,TONES.emerald);
    for(const [a,b,color] of edges)drawArrowSegment(svg,a,b,color);
    drawPill(svg,460,570,860,43,note,{...TONES[done?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 421,
    title: "421. Maximum XOR of Two Numbers in an Array \u2014 Binary trie",
    subtitle: "Prefer opposite bits from high to low in a binary trie, using $O(32n)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "3, 10, 5, 25, 2, 8" }],
    presets: [{ "name": "Example 1", "input": { "nums": [3, 10, 5, 25, 2, 8] } },
        { "name": "Example 2", "input": { "nums": [0] } },
        { "name": "Example 3", "input": { "nums": [1, 2] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { nums: [r(8),8+r(8),16+r(8),24+r(8),r(32),r(32)] };
    },
    code: [
        "class Solution {",
        "    struct trie",
        "    {",
        "        int val;",
        "        struct trie * next[2];",
        "    };",
        "",
        "    void insert(struct trie *obj, int val)",
        "    {",
        "        unsigned int mask = 1 << 31;",
        "",
        "        // Walk from the sign bit down so queries can settle the largest bits first.",
        "        while (mask)",
        "        {",
        "            int idx = (mask & val) != 0;",
        "",
        "            if (! obj->next[idx])",
        "                obj->next[idx] = new trie();",
        "",
        "            obj = obj->next[idx];",
        "            mask >>= 1;",
        "        }",
        "",
        "        obj->val = val;",
        "    }",
        "",
        "    int query(struct trie *obj, int val)",
        "    {",
        "        unsigned int mask = 1 << 31;",
        "",
        "        while (mask)",
        "        {",
        "            int idx = (mask & val) != 0;",
        "            int opposite = 1 - idx;",
        "            obj = obj->next[opposite] ? obj->next[opposite] : obj->next[idx];",
        "",
        "            mask >>= 1;",
        "        }",
        "",
        "        return obj->val;",
        "    }",
        "",
        "public:",
        "    int findMaximumXOR(vector<int>& nums) {",
        "        struct trie *obj = new trie();",
        "",
        "        for (int x : nums)",
        "            insert(obj, x);",
        "",
        "        int best = 0;",
        "",
        "        for (int x : nums)",
        "            best = max(best, x ^ query(obj, x));",
        "",
        "        return best;",
        "",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>8||nums.some(v=>!Number.isInteger(v)||v<0||v>2147483647))
            throw Error("nums needs 1 to 8 integers from 0 to 2147483647.");
        const root={}, steps=[];
        let best=0, pair=[], winningPath="", size=0;
        function record(phase,x,path,note) {
            const snap={phase,nums,size,x,path,note,best,pair};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const x of nums) {
            let node=root;
            for(let mask=2**31;mask;mask>>>=1)node=node[Number(!!(x&mask))]??={};
            node.val=x;
            size++;
            let path="";
            node=root;
            for(let b=31;b>=0;b--) {
                const bit=(x>>>b)&1;
                if(node[0]&&node[1])path+=bit;
                node=node[bit];
            }
            record("INSERT",x,path,"Store "+x+" at the end of its 32-bit path.");
        }
        for(const x of nums) {
            let node=root,path="";
            for(let mask=2**31;mask;mask>>>=1) {
                const idx=Number(!!(mask&x)), opposite=1-idx;
                if(node[0]&&node[1]) {
                    path+=opposite;
                    record("QUERY",x,path,"Bit "+Math.log2(mask)+" is "+idx+". Choose "+opposite+" to set this XOR bit.");
                }
                node=node[opposite]||node[idx];
            }
            const value=x^node.val;
            if(!pair.length||value>best) {
                best=value;
                pair=[x,node.val];
                winningPath=path;
            }
            record("COMPARE",x,path,x+" XOR "+node.val+" = "+value+".");
        }
        record("COMPLETE",pair[0],winningPath,"Maximum XOR = "+best+". Highlighted path leads to "+pair[1]+".");
        steps.at(-1).result=best;
        return steps;
    }
};
