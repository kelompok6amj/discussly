"use strict";
// Follow-distribution planner for the synthetic-profile seed.
// Pure logic — no DB access — so it is unit-testable.
//
// Greedy by deficit with seeded tiebreak: every iteration takes one follow
// slot from the VIP with the most remaining followers, so `placed` grows
// monotonically (guaranteed termination) and every VIP hits its target
// exactly. Tail fillers may follow just 1 VIP — realistic for new accounts.
Object.defineProperty(exports, "__esModule", { value: true });
exports.VIP_TARGETS = void 0;
exports.buildFollowPlan = buildFollowPlan;
exports.VIP_TARGETS = {
    jokowi: 100000,
    prabowo: 65000,
    gibran: 45000,
    puan: 30000,
    ahok: 25000,
    ridwankamil: 20000,
    ganjar: 15000,
    anies: 12000,
    bu_sari_dosen: 3000,
    bem_km_ft: 2500,
    raka_mahasiswa: 1200,
    alumni_2019: 800,
};
function mulberry32(seed) {
    return function () {
        let t = (seed += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function buildFollowPlan(targets) {
    const rand = mulberry32(42);
    const vips = Object.keys(targets);
    const remaining = { ...targets };
    const totalSlots = vips.reduce((a, v) => a + targets[v], 0);
    const fillerCount = Math.ceil(totalSlots / 2.2);
    const perFiller = {};
    let placed = 0;
    let f = 0;
    while (placed < totalSlots) {
        const fname = `synth_${String(f).padStart(6, '0')}`;
        f++;
        const want = 2 + Math.floor(rand() * 4); // 2..5 desired
        const follows = [];
        for (let k = 0; k < want && placed < totalSlots; k++) {
            let best = [];
            let bestN = -1;
            for (const v of vips) {
                const n = remaining[v];
                if (n <= 0)
                    continue;
                if (n > bestN) {
                    bestN = n;
                    best = [v];
                }
                else if (n === bestN) {
                    best.push(v);
                }
            }
            if (!best.length)
                break;
            const vip = best[Math.floor(rand() * best.length)];
            if (follows.includes(vip))
                continue; // one follow per filler per VIP
            follows.push(vip);
            remaining[vip]--;
            placed++;
        }
        if (follows.length >= 1)
            perFiller[fname] = follows;
    }
    return { fillerCount: Object.keys(perFiller).length, perFiller };
}
