export default {
    id: 458,
    title: "458. Poor Pigs \u2014 Outcome capacity",
    subtitle: "Multiply by the number of outcomes per pig until capacity reaches n in $O(1+\\log_b n)$ time and $O(1)$ space.",
    fields: [{ "key": "buckets", "label": "buckets", "type": "number", "placeholder": "1000" },
        { "key": "minutesToDie", "label": "minutesToDie", "type": "number", "placeholder": "15" },
        { "key": "minutesToTest", "label": "minutesToTest", "type": "number", "placeholder": "60" }],
    presets: [{ "name": "Example 1", "input": { "buckets": 1000, "minutesToDie": 15, "minutesToTest": 60 } },
        { "name": "Example 2", "input": { "buckets": 4, "minutesToDie": 15, "minutesToTest": 15 } },
        { "name": "Example 3", "input": { "buckets": 1, "minutesToDie": 1, "minutesToTest": 1 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { buckets: 50 + r(951), minutesToDie: 10, minutesToTest: 10 + r(50) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int poorPigs(int buckets, int minutesToDie, int minutesToTest) {",
        "        int pigs = 0;",
        "        int base = minutesToTest / minutesToDie + 1;",
        "        int capacity = 1;",
        "",
        "        // Each additional pig multiplies the number of distinguishable outcomes.",
        "        while (capacity < buckets)",
        "        {",
        "            capacity *= base;",
        "            ++ pigs;",
        "        }",
        "",
        "        return pigs;",
        "    }",
        "};"
    ],
    trace({buckets,minutesToDie,minutesToTest}) {
        if(!Number.isInteger(buckets)||buckets<1||buckets>1000)
            throw Error("buckets must be an integer from 1 to 1000.");
        if(!Number.isInteger(minutesToDie)||minutesToDie<1||minutesToDie>100)
            throw Error("minutesToDie must be an integer from 1 to 100.");
        if(!Number.isInteger(minutesToTest)||minutesToTest<minutesToDie||minutesToTest>100)
            throw Error("minutesToTest must be a whole number from minutesToDie through 100.");
        const rounds=Math.floor(minutesToTest/minutesToDie),base=rounds+1;
        const steps=[],rows=[];
        let pigs=0,capacity=1;
        function record(title,note) {
            rows.push([pigs,base+" ^ "+pigs,capacity,Math.max(0,buckets-capacity)]);
            steps.push({title,note,vars:{pigs,capacity,base,buckets},views:[
                {type:"array",label:"Outcome count per pig",items:[
                    {value:rounds+" full rounds",state:"active"},{value:"+ 1 survival",state:"highlight"},
                    {value:base+" outcomes",state:"found"}]},
                {type:"grid",label:"Capacity by number of pigs",colHeaders:["Pigs","Power","Capacity","Shortfall"],
                    rows:rows.slice(),states:rows.map((_,i)=>Array(4).fill(i===pigs?(capacity>=buckets?"found":"active"):"muted"))}
            ]});
        }
        record("Start with one outcome","With zero pigs there is only one possible observation.");
        while(capacity<buckets) {
            const before=capacity;
            capacity*=base;
            pigs++;
            record("Add pig "+pigs,before+" x "+base+" = "+capacity+" distinguishable outcomes.");
        }
        const final=steps.at(-1);
        final.title="Return "+pigs;
        final.note=capacity+" outcomes cover "+buckets+" buckets. This is the first sufficient capacity.";
        final.result=pigs;
        return steps;
    }
};
