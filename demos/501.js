import {TONES, PALETTE as P, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function tree(raw) {
    let values;
    try { values=JSON.parse(raw); } catch { throw Error("Use level-order JSON such as [1,null,2,2]."); }
    if(!Array.isArray(values)||!values.length||values[0]===null||values.some(v=>v!==null&&(!Number.isInteger(v)||Math.abs(v)>100000)))
        throw Error("root needs a numeric root and integer keys from -100000 to 100000 or null children.");
    const nodes=[{v:values[0],depth:0,path:[]}];
    let pos=1;
    for(const parent of nodes)for(const side of ["left","right"]) {
        const v=values[pos++];
        if(v==null)continue;
        parent[side]={v,depth:parent.depth+1,path:[...parent.path,parent]};
        nodes.push(parent[side]);
    }
    if(values.slice(pos).some(v=>v!==null))throw Error("Remove keys with no parent in root.");
    if(nodes.length>10||nodes.at(-1).depth>6)throw Error("Limit root to 10 nodes and 7 levels.");
    let rank=0;
    function place(u,low,high) {
        if(!u)return;
        if(u.v<low||u.v>high)throw Error("BST order fails at "+u.v+". Left keys must be <= their parent and right keys >= it.");
        place(u.left,low,u.v);
        u.x=300+(rank++-(nodes.length-1)/2)*Math.min(91,530/nodes.length);
        u.y=101+u.depth*Math.min(81,315/(nodes.at(-1).depth||1));
        place(u.right,u.v,high);
    }
    place(nodes[0],-Infinity,Infinity);
    return nodes;
}

function renderSvg({nodes,active,anchor,counts,best,modes,phase,note,key}) {
    const svg=createAtelierCanvas(920,544,note);
    drawAtelierHeader(svg,{title:"501. Find Mode in Binary Search Tree",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const path=active?[...active.path,active]:[];
    for(const u of nodes) {
        const tone=u===active?TONES.brass:u===anchor?TONES.teal:modes.includes(u.v)?TONES.emerald:path.includes(u)?TONES.indigo:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx:u.x,cy:u.y,r:21,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:u.x,y:u.y+4,fill:tone.fg,"font-size":String(u.v).length>5?9:12,"text-anchor":"middle"},u.v));
    }
    drawPill(svg,741,94,283,29,anchor?"Scanning for "+anchor.v:"Value frequencies",TONES.indigo);
    counts.forEach(([v,c],i)=>{
        drawPill(svg,648,128+i*28,91,24,v,v===key?TONES.brass:TONES.neutral);
        svg.appendChild(svgEl("rect",{x:704,y:120+i*28,width:143*c/nodes.length,height:16,rx:4,fill:modes.includes(v)?P.emerald:P.teal}));
        drawPill(svg,871,128+i*28,37,23,c,TONES.teal);
    });
    drawPill(svg,741,421,284,30,"Best count = "+(best>0?best:"-"),TONES.indigo);
    drawPill(svg,460,460,844,29,"Modes    ["+modes.join(", ")+"]",TONES.emerald);
    drawPill(svg,460,504,850,35,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    for(const u of nodes.slice(1)) {
        const a=u.path.at(-1),dx=u.x-a.x,dy=u.y-a.y,f=22/Math.hypot(dx,dy);
        drawArrowSegment(svg,[a.x+dx*f,a.y+dy*f],[u.x-dx*f,u.y-dy*f],path.includes(u)?P.brass:P.indigo);
    }
    return svg;
}

function find(root,scan) {
    const nodes=tree(root),steps=[],frequency=new Map(),modes=[];
    let best=scan?0:-Infinity;
    function show(phase,note,active,anchor,key) {
        const counts=[...frequency].sort((a,b)=>a[0]-b[0]);
        const snap={nodes,phase,note,active,anchor,counts,best,modes:[...modes],key};
        steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
    }
    function compare(value,count,u) {
        if(count>best){modes.length=0;best=count;}
        if(count===best)modes.push(value);
        show("COMPARE",value+" occurs "+count+" time(s). Best count = "+best+".",u,null,value);
    }
    function visit(u) {
        if(!u)return;
        if(scan) {
            let count=1;
            frequency.clear();
            frequency.set(u.v,count);
            show("ROOT","Count the subtree root "+u.v+" once.",u,u,u.v);
            function peek(v) {
                if(!v)return;
                if(v.v===u.v)++count;
                frequency.set(u.v,count);
                show("PEEK","Compare "+v.v+" with "+u.v+". Local count = "+count+".",v,u,u.v);
                peek(v.left);peek(v.right);
            }
            peek(u.left);peek(u.right);
            compare(u.v,count,u);
        } else {
            frequency.set(u.v,(frequency.get(u.v)||0)+1);
            show("COUNT","Increment frequency["+u.v+"] to "+frequency.get(u.v)+".",u,null,u.v);
        }
        visit(u.left);visit(u.right);
    }
    visit(nodes[0]);
    if(!scan)for(const [v,c] of [...frequency].sort((a,b)=>a[0]-b[0]))compare(v,c);
    if(scan) {
        frequency.clear();
        for(const value of modes)frequency.set(value,best);
    }
    show("COMPLETE","Return ["+modes.join(", ")+"] with frequency "+best+".");
    steps.at(-1).result=modes;
    return steps;
}

export default {
    id: 501, title: "501. Find Mode in Binary Search Tree — Frequency leaders",
    subtitle: "Compare $O(n^2)$ subtree scans with an $O(n\\log(n+1))$ ordered frequency map.",
    stageOnly: true,
    fields: [{key:"root",label:"BST in level order",type:"text",placeholder:"[1,null,2,2]"}],
    presets: [{name:"Repeated key",input:{root:"[1,null,2,2]"}},{name:"Tied modes",input:{root:"[3,2,5,2,null,5]"}},{name:"Both branches",input:{root:"[2,2,2]"}}],
    randomInput() {
        const a=Math.floor(Math.random()*12)-6,b=a+1,c=b+2;
        return {root:JSON.stringify([b,a,c,a,b,Math.random()<.5?b:c,c])};
    },
    approaches: [{
        name:"Subtree scans",subtitle:"Count matching descendants in $O(n^2)$ worst-case time and $O(h)$ stack space.",
        code: `class Solution {
public:
    void rec(TreeNode* root, int& best, vector<int>& modes)
    {
        if (!root) return;

        // Count the current node once before scanning its descendants.
        int count = 1;
        peek(root->left, root->val, count);
        peek(root->right, root->val, count);

        if (count == best)
            modes.push_back(root->val);
        else if (count > best)
        {
            modes.clear();
            modes.push_back(root->val);
            best = count;
        }

        rec(root->left, best, modes);
        rec(root->right, best, modes);
    }

    void peek(TreeNode* root, int value, int& count)
    {
        if (!root) return;
        if (root->val == value) ++count;
        peek(root->left, value, count);
        peek(root->right, value, count);
    }

    vector<int> findMode(TreeNode* root) {
        vector<int> modes;
        int best = 0;
        rec(root, best, modes);
        return modes;
    }
};`.split("\n"),
        trace({root}) {return find(root,true);}
    },{
        name:"Ordered map",subtitle:"Count $u$ distinct keys in $O(n\\log(u+1))$ time and $O(u+h)$ space.",
        code: `class Solution {
    void dfs(TreeNode* root, map<int, int>& frequency)
    {
        if (!root) return;
        ++frequency[root->val];
        dfs(root->left, frequency);
        dfs(root->right, frequency);
    }

public:
    vector<int> findMode(TreeNode* root) {
        map<int, int> frequency;
        dfs(root, frequency);
        vector<int> modes;
        int best = INT_MIN;

        // A new record invalidates all previous ties.
        for (auto& [value, count] : frequency)
        {
            if (best < count)
            {
                modes.clear();
                best = count;
            }
            if (best == count)
                modes.push_back(value);
        }

        return modes;
    }
};`.split("\n"),
        trace({root}) {return find(root,false);}
    }]
};
