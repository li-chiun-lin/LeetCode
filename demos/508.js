import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({nodes,active,sums,counts,leaders,phase,note,key}) {
    const svg=createAtelierCanvas(920,563,note);
    drawAtelierHeader(svg,{title:"508. Most Frequent Subtree Sum",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawPill(svg,294,90,503,26,"Node value above    |    Subtree sum below",TONES.indigo);
    for(const u of nodes) {
        const sum=sums[u.id];
        const tone=active===u?TONES.brass:leaders.includes(sum)?TONES.emerald:sum!=null?TONES.teal:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx:u.x,cy:u.y,r:24,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        for(const [dy,v] of [[-4,u.value],[11,sum??"?"]])
            svg.appendChild(svgEl("text",{x:u.x,y:u.y+dy,fill:dy<0?P.text:tone.fg,"text-anchor":"middle","font-size":10},v));
    }
    drawPill(svg,740,90,270,26,"Sum    /    frequency",TONES.indigo);
    counts.forEach(([s,c],i)=>{
        drawPill(svg,664,130+34*i,113,28,s,s===key?TONES.brass:TONES.neutral);
        for(let j=0;j<c;j++)svg.appendChild(svgEl("circle",{cx:743+16*j,cy:130+34*i,r:6,fill:leaders.includes(s)?P.emerald:P.teal}));
    });
    drawPill(svg,460,472,846,29,"Most frequent sums    ["+leaders.join(", ")+"]",TONES.emerald);
    drawPill(svg,460,519,854,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    for(const u of nodes.slice(1)) {
        const dx=u.parent.x-u.x,dy=u.parent.y-u.y,t=26/Math.hypot(dx,dy);
        drawArrowSegment(svg,[u.x+t*dx,u.y+t*dy],[u.parent.x-t*dx,u.parent.y-t*dy],
            u.parent===active?P.brass:sums[u.id]!=null?P.teal:P.borderStrong);
    }
    return svg;
}

export default {
    id: 508, title: "508. Most Frequent Subtree Sum — Postorder aggregation",
    subtitle: "Combine child sums and count $u$ distinct totals in $O(n\\log(u+1))$ time and $O(u+h)$ space.",
    stageOnly: true,
    fields: [{key:"root",label:"Level-order tree",type:"text",placeholder:"[5,2,-5]"}],
    presets: [{name:"Repeated sum",input:{root:"[5,2,-5]"}},{name:"Three leaders",input:{root:"[5,2,-3]"}},{name:"Zero totals",input:{root:"[0,1,-1,null,-1,1]"}}],
    randomInput() {
        const a=1+Math.floor(Math.random()*9),b=1+Math.floor(Math.random()*6);
        return {root:JSON.stringify([a,b,-b,a,-a,a,b])};
    },
    code: `class Solution {
    int dfs(TreeNode* root, map<int, int>& frequency)
    {
        if (!root) return 0;

        // Record one sum per real node after both child sums are known.
        int sum = root->val
            + dfs(root->left, frequency)
            + dfs(root->right, frequency);
        ++frequency[sum];
        return sum;
    }
public:
    vector<int> findFrequentTreeSum(TreeNode* root) {
        vector<int> result;
        map<int, int> frequency;
        dfs(root, frequency);

        int best = INT_MIN;
        for (auto& [sum, count] : frequency)
        {
            if (best < count)
            {
                result.clear();
                best = count;
            }
            if (best == count)
                result.push_back(sum);
        }

        return result;
    }
};`.split("\n"),
    trace({root}) {
        let values;
        try {values=JSON.parse(root);}catch{throw Error("Use level-order JSON such as [5,2,-5].");}
        if(!Array.isArray(values)||!values.length||values[0]===null||values.some(x=>x!==null&&(!Number.isInteger(x)||Math.abs(x)>100000)))
            throw Error("root needs a numeric root and values from -100000 to 100000, with null for missing children.");
        const nodes=[{id:0,value:values[0],y:141}],steps=[],frequency=new Map(),sums=[],leaders=[];
        let pos=1,rank=0;
        for(const parent of nodes)for(const side of ["left","right"]) {
            const value=values[pos++];
            if(value==null)continue;
            const child={value,parent,id:nodes.length,y:parent.y+70};
            if(child.y>425||child.id>=9)throw Error("Use up to 9 nodes across at most 5 levels.");
            parent[side]=child;nodes.push(child);
        }
        if(values.slice(pos).some(v=>v!=null))throw Error("Remove entries after the last available child slot.");
        function place(u) {
            if(!u)return;
            place(u.left);
            u.x=294+(rank++-(nodes.length-1)/2)*Math.min(105,526/nodes.length);
            place(u.right);
        }
        place(nodes[0]);
        function record(phase,note,key,active) {
            const counts=[...frequency].sort((a,b)=>a[0]-b[0]);
            const snap={nodes,phase,note,key,active,counts,sums:[...sums],leaders:[...leaders]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function dfs(u) {
            if(!u)return 0;
            const left=dfs(u.left),right=dfs(u.right),sum=u.value+left+right;
            frequency.set(sum,(frequency.get(sum)||0)+1);
            sums[u.id]=sum;
            record("POSTORDER",u.value+" + ("+left+") + ("+right+") = "+sum+". Frequency = "+frequency.get(sum)+".",sum,u);
            return sum;
        }
        dfs(nodes[0]);
        let best=-Infinity;
        for(const [sum,count] of [...frequency].sort((a,b)=>a[0]-b[0])) {
            if(count>best){leaders.length=0;best=count;}
            if(count===best)leaders.push(sum);
            record("COMPARE","Sum "+sum+" occurs "+count+" time(s). Highest frequency = "+best+".",sum);
        }
        record("COMPLETE","Return ["+leaders.join(", ")+"] with frequency "+best+".");
        steps.at(-1).result=leaders;
        return steps;
    }
};
