/**
 * Compact solved-only manifest loader and versioned schema decoder.
 */

export const MANIFEST_URL = "site/manifest.min.json?v=46eb070218";

const DIFF_CODE_MAP = {
    E: "Easy",
    M: "Medium",
    H: "Hard",
    U: "Unknown",
};

export function decodeCompactManifest(payload) {
    if (!payload || typeof payload !== "object" || payload.v !== 1) {
        throw new Error(`Unsupported manifest schema version: ${payload?.v}`);
    }
    const tagsTable = Array.isArray(payload.t) ? payload.t : [];
    const rows = Array.isArray(payload.p) ? payload.p : [];
    const overrides = payload.o && typeof payload.o === "object" ? payload.o : {};

    const problems = rows.map((row) => {
        const [id, title, diffCode, tagIndices, demoFlag] = row;
        const diff = DIFF_CODE_MAP[diffCode];
        if (!diff) {
            throw new Error(`Unknown difficulty code ${String(diffCode)} for problem #${id}`);
        }
        const override = overrides[String(id)];
        const bucket = override ? String(override[0]) : String(Math.floor(id / 1000) * 1000);
        const path = override ? String(override[1]) : `${bucket}/${id}. ${title}.md`;
        const tags = Array.isArray(tagIndices) ? tagIndices.map((idx) => tagsTable[idx]).filter(Boolean) : [];
        return {
            id,
            title,
            diff,
            tags,
            bucket,
            path,
            solved: true,
            demo: Boolean(demoFlag),
        };
    });

    return { problems };
}

export async function loadManifest(url = MANIFEST_URL) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
    const payload = await resp.json();
    const { problems: solvedProblems } = decodeCompactManifest(payload);

    const problemsById = new Map();
    const demoCountsByTag = {};
    const byBucket = {};
    const byTagMap = new Map();
    let demoCount = 0;

    for (const p of solvedProblems) {
        problemsById.set(p.id, p);
        byBucket[p.bucket] = (byBucket[p.bucket] || 0) + 1;
        if (p.demo) demoCount += 1;
        if (Array.isArray(p.tags)) {
            for (const tag of p.tags) {
                byTagMap.set(tag, (byTagMap.get(tag) || 0) + 1);
                if (p.demo) {
                    demoCountsByTag[tag] = (demoCountsByTag[tag] || 0) + 1;
                }
            }
        }
    }

    const byTag = Object.fromEntries(
        [...byTagMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    );

    return {
        manifest: {
            counts: {
                total: solvedProblems.length,
                solved: solvedProblems.length,
                unsolved: 0,
                demos: demoCount,
                byBucket,
                byTag,
            },
            problems: solvedProblems,
        },
        problemsById,
        demoCountsByTag,
    };
}
