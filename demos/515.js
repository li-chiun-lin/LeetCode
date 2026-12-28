import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({nodes,queue,winners,current,result,phase,note}) {
    const svg=createAtelierCanvas(920,560,note);
    drawAtelierHeader(svg,{title:"515. Find Largest Value in Each Tree Row",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawPill(svg,756,94,235,28,"Maximum per row",TONES.indigo);
    if(!nodes.length)drawPill(svg,331,251,390,39,"Empty tree    []",TONES.neutral);
    for(const u of nodes) {
        const lead=winners[u.depth]===u;
        const tone=u===current?TONES.brass:lead?TONES.emerald:queue.includes(u)?TONES.indigo:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx:u.x,cy:u.y,r:26,stroke:tone.border,"stroke-width":lead?3:1.5,fill:tone.fill}));
        svg.appendChild(svgEl("text",{x:u.x,y:u.y+4,fill:tone.fg,"text-anchor":"middle","font-size":Math.min(14,75/String(u.v).length)},u.v));
        if(lead)drawPill(svg,758,u.y,235,33,"Row "+u.depth+"    "+u.v,u.depth<result.length?TONES.emerald:TONES.brass);
    }
    drawPill(svg,460,433,846,26,"Queue    "+(queue.length?queue.map(u=>u.v).join("   /   "):"empty"),TONES.indigo);
    drawPill(svg,460,472,845,30,"Result    ["+result.join(", ")+"]",TONES.teal);
    drawPill(svg,460,516,848,36,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    for(const u of nodes.slice(1)) {
        const a=u.parent,dx=u.x-a.x,dy=u.y-a.y,t=27/Math.hypot(dx,dy);
        drawArrowSegment(svg,[a.x+dx*t,a.y+dy*t],[u.x-dx*t,u.y-dy*t],a===current?P.brass:P.indigo);
    }
    for(const u of winners) {
        const y=u.y+30;
        svg.appendChild(svgEl("path",{d:"M"+u.x+" "+(y-4)+" V"+y+" H613 V"+u.y,stroke:P.teal,fill:"none","stroke-dasharray":"4 3"}));
        drawArrowSegment(svg,[613,u.y],[637,u.y],P.teal);
    }
    return svg;
}

export default {
    id: 515, title: "515. Find Largest Value in Each Tree Row — Breadth-first maxima",
    subtitle: "Isolate each queue level and record its largest value in $O(n)$ time and $O(w)$ auxiliary space.",
    stageOnly: true,
    fields: [{key:"root",label:"Level-order tree",type:"text",placeholder:"[1,3,2,5,3,null,9]"}],
    presets: [{name:"Late maximum",input:{root:"[1,3,2,5,3,null,9]"}},{name:"Negative values",input:{root:"[-4,-7,-9,null,-10]"}},{name:"Empty tree",input:{root:"[]"}}],
    randomInput() {return {root:JSON.stringify(Array.from({length:9},()=>Math.floor(Math.random()*50)-25))};},
    code: `class Solution
{
public:
    vector<int> largestValues(TreeNode* root)
    {
        vector<int> result;
        if (!root) return result;

        queue<TreeNode*> nodesQueue;
        nodesQueue.push(root);

        while (!nodesQueue.empty())
        {
            // Children enqueued below belong to the next row.
            int levelSize = nodesQueue.size();
            int maxVal = INT_MIN;

            for (int i = 0; i < levelSize; ++i)
            {
                TreeNode* currentNode = nodesQueue.front();
                nodesQueue.pop();

                maxVal = max(maxVal, currentNode->val);

                if (currentNode->left) nodesQueue.push(currentNode->left);
                if (currentNode->right) nodesQueue.push(currentNode->right);
            }

            result.push_back(maxVal);
        }

        return result;
    }
};`.split("\n"),
    trace({root}) {
        let values;
        try {values=JSON.parse(root);}catch{throw Error("Use JSON level order such as [1,null,3] or [].");}
        if(!Array.isArray(values)||values.some(v=>v!==null&&(!Number.isInteger(v)||v< -2147483648||v>2147483647)))
            throw Error("root must be a JSON array of signed 32-bit integers or null child slots.");
        const nodes=values[0]==null?[]:[{v:values[0],depth:0}],steps=[],result=[],winners=[];
        let pos=1,rank=0;
        for(const parent of nodes)for(const side of ["left","right"]) {
            const v=values[pos++];
            if(v==null)continue;
            if(parent.depth>=4||nodes.length>=10)throw Error("Use up to 10 nodes across 5 rows.");
            parent[side]={v,parent,depth:parent.depth+1};
            nodes.push(parent[side]);
        }
        if(values.slice(pos).some(v=>v!==null))throw Error("A tree value appears after all parent slots are full.");
        function layout(u) {
            if(!u)return;
            layout(u.left);
            u.x=313+(rank++-(nodes.length-1)/2)*Math.min(112,562/nodes.length);
            u.y=115+65*u.depth;
            layout(u.right);
        }
        layout(nodes[0]);
        const queue=nodes.slice(0,1);
        function show(phase,note,current) {
            const snap={phase,note,current,nodes,queue:[...queue],winners:[...winners],result:[...result]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        while(queue.length) {
            const levelSize=queue.length;
            let maxVal=-2147483648;
            show("LEVEL","Read exactly "+levelSize+" nodes before starting the next row.");
            for(let i=0;i<levelSize;i++) {
                const u=queue.shift();
                if(i===0||u.v>maxVal)winners[u.depth]=u;
                maxVal=Math.max(maxVal,u.v);
                if(u.left)queue.push(u.left);
                if(u.right)queue.push(u.right);
                show("COMPARE","Visit "+u.v+". Row "+u.depth+" maximum so far = "+maxVal+".",u);
            }
            result.push(maxVal);
            show("APPEND","All nodes in this row have been compared. Append "+maxVal+".");
        }
        show("COMPLETE","Return ["+result.join(", ")+"] in level order.");
        steps.at(-1).result=result;
        return steps;
    }
};
