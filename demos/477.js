export default {
    id: 477,
    title: "477. Total Hamming Distance \u2014 Bit contributions",
    subtitle: "Sum the $k(n-k)$ unequal pairs in each bit column in $O(32n)$ time and $O(1)$ space.",
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "4, 14, 2" }],
    presets: [{ "name": "Example 1", "input": { "nums": [4, 14, 2] } },
        { "name": "Example 2", "input": { "nums": [4, 14, 4] } },
        { "name": "Example 3", "input": { "nums": [0] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => r(256));
        return { nums: values(7) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int totalHammingDistance(vector<int>& nums) {",
        "        int result = 0;",
        "        int n = nums.size();",
        "        unsigned int mask = 1;",
        "",
        "        // Each one pairs with every zero in this column exactly once.",
        "        while (mask)",
        "        {",
        "            int k = 0;",
        "            for (int x : nums)",
        "                if (x & mask)",
        "                    ++ k;",
        "",
        "            result += k * (n - k);",
        "            mask <<= 1;",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>16||nums.some(v=>!Number.isInteger(v)||v<0||v>1e9))
            throw Error("nums needs 1 to 16 integers between 0 and 1000000000.");
        const n=nums.length,steps=[],contributions=[];
        let mask=1,result=0;
        while(mask) {
            const bit=contributions.length;
            let k=0;
            for(const x of nums)if(x&mask)++k;
            result+=k*(n-k);
            contributions.push(k*(n-k));
            const high=8*Math.floor(bit/8)+7,columns=Array.from({length:8},(_,i)=>high-i);
            const rows=nums.map(v=>columns.map(c=>(v>>>c)&1));
            steps.push({title:"Bit "+bit+" adds "+k*(n-k),note:k+" ones paired with "+(n-k)+" zeros contribute "+k*(n-k)+" differences.",
                vars:{mask,n,k,result},views:[
                    {type:"grid",label:"Current byte",rows,rowHeaders:nums,colHeaders:columns,
                     states:rows.map(row=>row.map((v,j)=>columns[j]===bit?v?"found":"active":"muted"))},
                    {type:"array",label:"Contribution by bit, starting at 0",items:contributions.slice()}
                ]});
            mask=(mask<<1)>>>0;
        }
        steps.push({title:"Return "+result,note:"The unsigned mask has shifted past bit 31. Sum all column contributions.",
            vars:{mask,n,result},views:[{type:"array",label:"Input",items:nums},
            {type:"grid",label:"Differences by bit",rowHeaders:["0-7","8-15","16-23","24-31"],
             rows:[0,8,16,24].map(i=>contributions.slice(i,i+8))}]});
        steps.at(-1).result=result;
        return steps;
    }
};
