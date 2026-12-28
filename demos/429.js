import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({nodes,queue,rows,active,remaining,phase,note}) {
    const depth=nodes.at(-1)?.depth||0;
    const h=Math.max(444,309+depth*84);
    const svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"429. N-ary Tree Level Order Traversal",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"indigo"});
    drawCard(svg,22,70,556,h-224);
    drawCard(svg,594,70,302,h-224);
    drawPill(svg,745,98,220,27,"Output by level",TONES.teal);
    if (!nodes.length) drawPill(svg,298,180,210,32,"Empty tree   [ ]",TONES.neutral);
    const path=new Set(),positions=[];
    for(let v=active;v;v=v.parent)path.add(v);
    for(let level=0;level<=depth;level++) {
        const group=nodes.filter(v=>v.depth===level);
        group.forEach((v,j)=>{
            const x=40+520*(j+.5)/group.length,y=113+level*84;
            positions[v.id]=[x,y];
            const color=path.has(v)?P.brass:queue.includes(v)?P.indigo:
                j<(rows[level]?.length||0)?P.emerald:P.textMuted;
            svg.appendChild(svgEl("circle",{cx:x,cy:y,r:21,fill:P.cardInner,stroke:color,"stroke-width":2}));
            svg.appendChild(svgEl("text",{x,y:y+4,fill:color,"font-size":12,"text-anchor":"middle"},v.value));
        });
        if(rows[level])drawPill(svg,745,143+level*53,275,34,"L"+level+"   [ "+rows[level].join(", ")+" ]",TONES.teal);
    }
    for(const v of nodes.slice(1)) {
        const [x,y]=positions[v.id],[a,b]=positions[v.parent.id];
        const scale=22/Math.hypot(x-a,y-b);
        drawArrowSegment(svg,[a+(x-a)*scale,b+(y-b)*scale],[x-(x-a)*scale,y-(y-b)*scale],
            path.has(v)?P.brass:P.borderStrong);
    }
    drawCard(svg,22,h-139,874,59);
    drawPill(svg,132,h-110,187,28,"Queue   |   "+remaining+" this level",TONES.neutral);
    const pitch=Math.min(70,640/Math.max(1,queue.length));
    queue.forEach((v,i)=>drawPill(svg,235+pitch*(i+.5),h-110,pitch-4,30,v.value,i<remaining?TONES.brass:TONES.indigo));
    drawPill(svg,460,h-39,852,40,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 429,
    title: "429. N-ary Tree Level Order Traversal \u2014 Level order",
    subtitle: "Consume one queue snapshot per tree level in $O(n)$ time and $O(n)$ space including output.",
    stageOnly: true,
    fields: [{ "key": "root", "label": "root", "type": "text", "placeholder": "[1,null,3,2,4,null,5,6]" }],
    presets: [{ "name": "Example 1", "input": { "root": "1,null,3,2,4,null,5,6" } },
        { "name": "Example 2", "input": { "root": "1" } },
        { "name": "Example 3", "input": { "root": "1,null,2,3" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { root: JSON.stringify([r(9)+1,null,...values(3),null,...values(2),null,...values(1+r(2))]) };
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<vector<int>> levelOrder(Node* root) {",
        "        vector<vector<int>> result;",
        "        queue<Node*> queue;",
        "        int size = 0;",
        "",
        "        if (! root)",
        "            return result;",
        "",
        "        queue.push(root);",
        "",
        "        // Children appended during this round belong to the next output row.",
        "        while (size = queue.size())",
        "        {",
        "            result.push_back({});",
        "",
        "            while (size --)",
        "            {",
        "                auto u = queue.front();",
        "                queue.pop();",
        "",
        "                result.back().push_back(u->val);",
        "",
        "                for (auto& v : u->children)",
        "                    if (v)",
        "                        queue.push(v);",
        "            }",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({root}) {
        let data;
        try {data=JSON.parse(root.trim().startsWith("[")?root:"["+root+"]");}
        catch {throw Error("Use level order with null between child groups, e.g. [1,null,2,3,null,4].");}
        if(!Array.isArray(data)||data.some(v=>v!==null&&(!Number.isInteger(v)||Math.abs(v)>10000))||
            (data.length>1&&(data[0]===null||data[1]!==null)))
            throw Error("Begin with a root and null, then integer child groups from -10000 to 10000. Use [] for empty.");
        const nodes=[],steps=[],rows=[];
        if(data[0]!=null)nodes.push({id:0,value:data[0],depth:0,children:[]});
        let cursor=2;
        for(const parent of nodes) {
            while(cursor<data.length&&data[cursor]!=null) {
                const depth=parent.depth+1;
                if(depth>5||nodes.filter(v=>v.depth===depth).length>=8)
                    throw Error("Keep the drawing within 6 levels and 8 nodes per level.");
                const child={value:data[cursor++],parent,depth,id:nodes.length,children:[]};
                nodes.push(child);
                parent.children.push(child);
            }
            cursor++;
        }
        if(cursor<data.length)throw Error("Remove child groups without a parent.");
        const queue=nodes.slice(0,1);
        function frame(phase,note,remaining,active) {
            const snap={phase,note,remaining,active,nodes,queue:queue.slice(),rows:structuredClone(rows)};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        while(queue.length) {
            let size=queue.length;
            rows.push([]);
            frame("LEVEL","Process "+size+" nodes before advancing to the next level.",size);
            while(size--) {
                const u=queue.shift();
                rows.at(-1).push(u.value);
                queue.push(...u.children);
                frame("VISIT","Append "+u.value+" to level "+u.depth+" and enqueue "+u.children.length+" children.",size,u);
            }
        }
        frame("COMPLETE","Queue empty. Return "+rows.length+" level groups.",0);
        steps.at(-1).result=rows;
        return steps;
    }
};
