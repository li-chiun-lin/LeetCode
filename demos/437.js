import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawArrowSegment, drawPill, svgEl } from "../site/atelier_svg.js";

function renderSvg({nodes,path,endpoints,prefixes,sum,targetSum,phase,note,count}) {
    const h=Math.max(475,268+80*(nodes.at(-1)?.level||0));
    const svg=createAtelierCanvas(920,h,note),done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"437. Path Sum III",badgeText:phase,
        badgeTone:done?"emerald":phase==="MATCH"?"teal":"brass"});
    drawCard(svg,24,71,535,h-172);
    drawCard(svg,578,71,318,h-172);
    const positions=[],edges=[];
    nodes.forEach(v=>{
        const row=nodes.filter(n=>n.level===v.level);
        const cx=40+500*(row.indexOf(v)+.5)/row.length,cy=121+v.level*80;
        positions[v.id]=[cx,cy];
        const hits=endpoints[v.id]||0;
        const color=hits?P.emerald:path.includes(v.id)?P.brass:P.textMuted;
        svg.appendChild(svgEl("circle",{cx,cy,r:25,fill:hits?P.emeraldBg:P.cardInner,stroke:color,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:cx,y:cy+4,fill:color,"text-anchor":"middle",
            "font-size":Math.min(15,76/String(v.value).length)},v.value));
        if(hits)drawPill(svg,cx+20,cy-21,30,20,"+"+hits,TONES.emerald);
        if(v.parent!=null)edges.push([v.parent,v.id]);
    });
    for(const [parent,id] of edges) {
        const [a,b]=positions[parent],[x,y]=positions[id],f=27/Math.hypot(x-a,y-b);
        drawArrowSegment(svg,[a+(x-a)*f,b+(y-b)*f],[x-(x-a)*f,y-(y-b)*f],path.includes(id)?P.brass:P.borderStrong);
        if(!nodes[parent].left||!nodes[parent].right)
            drawPill(svg,(a+x)/2,(b+y)/2,26,18,nodes[parent].left?"L":"R",TONES.neutral);
    }
    if(!nodes.length)drawPill(svg,292,213,170,29,"Empty tree",TONES.neutral);
    drawPill(svg,737,103,270,29,"Target = "+targetSum+"    Paths = "+count,TONES.emerald);
    drawPill(svg,737,148,272,28,done?"Green nodes end matching paths":"Need prefix "+(sum-targetSum),TONES.brass);
    drawPill(svg,737,190,260,25,"Active prefixes / frequencies",TONES.indigo);
    prefixes.forEach(([value,freq],i)=>drawPill(svg,737,225+i*32,233,26,value+"     x "+freq,
        !done&&+value===sum-targetSum?TONES.teal:TONES.neutral));
    drawPill(svg,460,h-50,852,44,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 437,
    title: "437. Path Sum III \u2014 Path prefix sums",
    subtitle: "Count matching path prefixes and backtrack their frequencies in $O(n \\log(n+1))$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "root", "label": "root", "type": "text", "placeholder": "[10,5,-3,3,2,null,11,3,-2,null,1]" },
        { "key": "targetSum", "label": "targetSum", "type": "number", "placeholder": "8" }],
    presets: [{ "name": "Example 1", "input": { "root": "10,5,-3,3,2,null,11,3,-2,null,1", "targetSum": 8 } },
        { "name": "Example 2", "input": { "root": "1", "targetSum": 1 } },
        { "name": "Example 3", "input": { "root": "0,0,0", "targetSum": 0 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        const nodes=values(7).map(v=>v-4);
        return {root:JSON.stringify(nodes),targetSum:nodes[1]+nodes[3]};
    },
    code: [
        "class Solution {",
        "    int dfs(TreeNode* root, long long sum, int target, map<long long, int>& hit)",
        "    {",
        "        if (! root)",
        "            return 0;",
        "",
        "        sum += root->val;",
        "        // Query before inserting this prefix to exclude empty paths when target is zero.",
        "        int result = hit[sum - target];",
        "        ++ hit[sum];",
        "",
        "        result +=",
        "            dfs(root->left, sum, target, hit) +",
        "            dfs(root->right, sum, target, hit);",
        "",
        "        // Sibling subtrees must see only the prefixes of their own ancestors.",
        "        -- hit[sum];",
        "        return result;",
        "    }",
        "",
        "public:",
        "    int pathSum(TreeNode* root, int targetSum) {",
        "        map<long long, int> hit;",
        "",
        "        hit[0] = 1;",
        "",
        "        return dfs(root, 0, targetSum, hit);",
        "    }",
        "};"
    ],
    trace({root,targetSum}) {
        let data;
        try {data=JSON.parse(root.trim().startsWith("[")?root:"["+root+"]");}
        catch {throw Error("root needs level-order values with null gaps, for example [1,null,2].");}
        if(!Array.isArray(data)||data.some(v=>v!==null&&(!Number.isInteger(v)||Math.abs(v)>1e9)))
            throw Error("Use integers between -1000000000 and 1000000000 or null. Use [] for the empty tree.");
        if(!Number.isInteger(targetSum)||Math.abs(targetSum)>1000)
            throw Error("targetSum must be an integer from -1000 to 1000.");
        const nodes=[],steps=[],hit=new Map([[0,1]]),path=[],endpoints=[];
        let cursor=1,count=0;
        if(data[0]!=null)nodes.push({id:0,value:data[0],level:0});
        for(const parent of nodes)for(const side of ["left","right"]) {
            const value=data[cursor++];
            if(value==null)continue;
            const level=parent.level+1;
            if(level>5||nodes.filter(v=>v.level===level).length>=8)
                throw Error("Keep root within 6 levels and 8 nodes on each level.");
            parent[side]={id:nodes.length,parent:parent.id,value,level};
            nodes.push(parent[side]);
        }
        if(cursor<data.length)throw Error("root contains entries without a parent. Remove trailing child groups.");
        function frame(phase,note,sum) {
            const snap={phase,note,sum,nodes,targetSum,path:[...path],endpoints:[...endpoints],count,
                prefixes:[...hit].filter(([,n])=>n>0)};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function dfs(node,sum) {
            if(!node)return 0;
            path.push(node.id);
            sum+=node.value;
            let result=hit.get(sum-targetSum)||0;
            count+=result;
            endpoints[node.id]=result;
            frame(result?"MATCH":"LOOKUP","Prefix "+sum+" finds "+result+" matching ancestors before insertion.",sum);
            hit.set(sum,(hit.get(sum)||0)+1);
            frame("PUSH","Include prefix "+sum+" for the children of "+node.value+".",sum);
            result+=dfs(node.left,sum)+dfs(node.right,sum);
            hit.set(sum,hit.get(sum)-1);
            path.pop();
            frame("RESTORE","Remove one copy of "+sum+" before leaving the subtree.",sum-node.value);
            return result;
        }
        const result=dfs(nodes[0],0);
        frame("COMPLETE","Return "+result+" downward paths. Each green badge counts paths ending there.",0);
        steps.at(-1).result=result;
        return steps;
    }
};
