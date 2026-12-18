// data.js — the story itself: curves, phases, symptoms, endings.
//
// Every curve is a pure function of the day (0..14) and the branch
// ("recover" | "worsen" | "memory"), normalized to 0..1 — except oxygen,
// which returns a percentage. The simulation and the chart both read from
// here, so what you see in the scene and what you see on the graph can
// never disagree.

export const DAY_MIN = 0;
export const DAY_MAX = 14;

export const sig = (d, c, k) => 1 / (1 + Math.exp(-k * (d - c)));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- curves ---

/** Viral load: the number of virus particles, relative to its peak. */
export function viralLoad(d, branch) {
  if (branch === 'memory') {
    // a memory response meets the virus before it can found a colony:
    // one clean blip, gone by about day three
    const blip = 0.15 * Math.exp(-((d - 1.2) ** 2) / (2 * 0.6 ** 2));
    return clamp(blip, 0, 1);
  }
  const cPeak = branch === 'worsen' ? 4.3 : 3.6;
  const kRise = branch === 'worsen' ? 1.0 : 1.2;
  const rise = sig(d, cPeak, kRise);
  if (branch === 'worsen') {
    const fall = 1 - 0.78 * sig(d, 9.6, 0.8); // still substantial at day 14
    return clamp(rise * fall * 1.12, 0, 1);
  }
  const fall = 1 - sig(d, 7.9, 1.25);
  return clamp((rise * fall) / 0.86, 0, 1);
}

/** Immune response: innate alarm + adaptive countersurge, relative scale. */
export function immune(d, branch) {
  if (branch === 'memory') {
    const preload = 0.55 + 0.30 * sig(d, 1.2, 1.0);
    return clamp(preload * (1 - 0.45 * sig(d, 3.0, 1.0)), 0, 1);
  }
  const innate = 0.24 * sig(d, 1.8, 0.9);
  const adaptive = (branch === 'worsen' ? 0.72 : 0.62) * sig(d, branch === 'worsen' ? 4.6 : 4.3, 0.85);
  const base = innate + adaptive;
  if (branch === 'worsen') {
    // dysregulated: rises further, comes down only slowly and partly
    const surge = 0.25 * sig(d, 6.4, 0.8);
    const decay = 1 - 0.45 * sig(d, 11.0, 1.1);
    return clamp((base + surge) * decay + 0.08, 0, 1);
  }
  const decay = 1 - 0.85 * sig(d, 9.8, 0.9);
  return clamp(base * decay + 0.10, 0, 1);
}

/** Inflammation / symptom burden — what the person actually feels. */
export function inflammation(d, branch) {
  if (branch === 'memory') {
    return clamp(0.28 * sig(d, 1.0, 1.0) * (1 - sig(d, 2.0, 0.8)), 0, 1);
  }
  if (branch === 'worsen') {
    const early = 0.30 * sig(d, 2.0, 0.9) + 0.55 * sig(d, 4.6, 0.8);
    const storm = 0.55 * sig(d, 6.0, 0.7);          // the alarm becomes the disease
    const care = 1 - 0.60 * sig(d, 9.8, 1.3);       // supportive care bends it down
    return clamp((early + storm) * care, 0, 1);
  }
  const rise = 0.26 * sig(d, 2.2, 0.9) + 0.62 * sig(d, 4.6, 0.8);
  const fall = 1 - 0.92 * sig(d, 7.3, 1.0);
  return clamp(rise * fall + 0.03, 0, 1);
}

/** Blood-oxygen saturation, in percent. */
export function oxygen(d, branch) {
  if (branch === 'worsen') {
    return 97 - 11 * sig(d, 6.4, 0.7) + 5 * sig(d, 10.8, 1.0);
  }
  return 97 - 1.2 * sig(d, 5.0, 1.4); // a gentle dip at the peak, nothing more
}

/** Fraction of the tissue sheet that is infected at a given day. */
export function infectedFraction(d, branch) {
  const vl = viralLoad(d, branch);
  if (branch === 'memory') return clamp(vl * 0.35, 0, 0.05); // a few cells, killed at once
  return clamp(vl * (branch === 'worsen' ? 0.62 : 0.52), 0, 0.55);
}

/** Fraction of cells irreversibly damaged (the worsening branch only). */
export function damagedFraction(d, branch) {
  if (branch !== 'worsen') return 0;
  return clamp(0.38 * sig(d, 7.4, 1.1), 0, 0.4);
}

// ---------------------------------------------------------------- phases ---

// Each phase: id, day span, chapter label, title, narration, the symptoms
// it produces and what they mean, and what is happening underneath.

const P = {
  exposure: {
    id: 'exposure', span: [0, 1.2], chapter: 'Day 0',
    title: 'Day 0 · The handshake',
    text: 'A droplet settles on the airway and a handful of SARS-CoV-2 particles touch down on the epithelium — the sheet of cells lining your breathing pipes. Each virus wears spike proteins shaped to fit a host-door receptor called ACE2, which sits on the surface of these cells like tiny doorknobs. When a spike turns in the lock, the cell folds around the virus and lets it in. Inside, the virus hands its RNA to the cell’s own machinery and the cell begins, unknowingly, to build viruses.',
    symptoms: [
      ['Nothing yet', 'Incubation is quiet: the virus is copying itself cell by cell, still far below the threshold where any alarm would sound. Most people feel nothing for one to three days.'],
    ],
    inside: [
      'Spike binds ACE2 → the cell swallows the virus (endocytosis).',
      'Viral RNA is released; ribosomes start making viral parts.',
      'New particles assemble and bud out to infect the neighbours.',
    ],
  },
  innate: {
    id: 'innate', span: [1.2, 3.4], chapter: 'Days 1–3',
    title: 'Days 1–3 · The alarm',
    text: 'The infected cells sense they are being hijacked. They sound the earliest alarm the body has: interferons — warning proteins that shout “virus!” and put every neighbouring cell on high alert, locking down their own factories so the virus cannot borrow them. Meanwhile the first responders arrive: macrophages and neutrophils, cells that simply eat anything that looks wrong. The tissue grows warmer and blood vessels widen — inflammation, the body’s repair-and-defence mode, switched on.',
    symptoms: [
      ['Scratchy throat', 'The virus is multiplying in the throat’s cells and the patrols have found the smoke. The scratch is the alarm, not the invasion.'],
      ['Low fever', 'Interferons turn up the body’s thermostat. Heat slows viral copying and helps immune cells move — a deliberate saboteur’s move by the virus’s enemy.'],
      ['Tiredness', 'Immune mobilisation is expensive. Energy and sleep are being redirected to the defence; the slowness is the cost of winning.'],
    ],
    inside: [
      'Infected cells release interferons; neighbours switch on antiviral genes.',
      'Macrophages and neutrophils swarm in and engulf debris and virus.',
      'Blood vessels dilate — heat, redness, swelling: inflammation begins.',
    ],
  },
  adaptive: {
    id: 'adaptive', span: [3.4, 6.2], chapter: 'Days 3–6',
    title: 'Days 3–6 · The countersurge',
    text: 'A dendritic cell — the immune system’s courier — has carried a sample of the virus to the lymph nodes and come back with an army. T cells that match this exact virus multiply into squads (clonal expansion). Killer T cells (CD8) hunt down infected cells and destroy them before they can build more virus — the coughing fits of these days are partly your own immune system clearing the quarter. B cells begin producing antibodies: Y-shaped tags that stick to free virus and neutralise it. This is when symptoms are loudest — and note why: the peak is the response, not the virus. Viral load tops out right around now, and starts to fall as the countersurge lands.',
    symptoms: [
      ['High fever, aches', 'The full adaptive response is mobilising. Cytokines — the alarm chemicals — deliberately induce fever and body aches to slow the virus and bed you down for the fight.'],
      ['Cough', 'Mucus and coughing expel infected cells and debris. The CD8 T cells are demolishing infected cells; the cough is the dust clearing.'],
      ['Loss of taste & smell', 'A coronavirus signature: ACE2 doors also sit on cells supporting the nerves of taste and smell. With them inflamed, the signals are garbled — a clue about where the virus actually is.'],
      ['Worst days', 'Symptom peak tracks the immune response, which peaks a day or two after viral load. Feeling terrible on day 5 often means the battle is already turning.'],
    ],
    inside: [
      'Dendritic cell presents viral antigen in the lymph node.',
      'Matching T and B cells expand into squads (clonal expansion).',
      'CD8 T cells kill infected cells; antibodies tag free virus.',
      'Viral load peaks near day 5 — then the curve bends down.',
    ],
  },

  // --- recovery branch ---
  turning: {
    id: 'turning', span: [6.2, 10], chapter: 'Days 6–10', branch: 'recover',
    title: 'Days 6–10 · The turning',
    text: 'The virus is losing its footing: antibodies cover the free particles, infected cells are being removed faster than they are made, and production lines inside the tissue are being shut down cell by cell. Fever breaks, the cough loosens, appetite returns. What remains is repair — the airway lining regrows, mucus clears, and the exhausted immune system powers down. A cough can linger for a week or two: the airway is still patching its pavement.',
    symptoms: [
      ['Fever breaking', 'Viral load is falling and the alarm can stand down; the thermostat returns to normal.'],
      ['Lingering cough', 'The airway lining is still repairing. A dry cough after the fever is the sound of pavement being repaved — often the last thing to go.'],
      ['Fatigue fading', 'With the battle won, energy goes back to normal life. Tiredness can trail for days — the body settling the bill.'],
    ],
    inside: [
      'Antibodies neutralise remaining virus; infected cells are cleared.',
      'Inflammation subsides; repair of the airway lining begins.',
      'Most immune cells undergo apoptosis — the army disbands.',
    ],
  },
  clearing: {
    id: 'clearing', span: [10, 14.001], chapter: 'Days 10–14', branch: 'recover',
    title: 'Days 10–14 · Cleared, and on watch',
    text: 'The infection is over: virus is undetectable, symptoms have resolved. But a garrison remains. Memory B and T cells — copies of the squads that won this fight — stay behind, some patrolling the tissue, some settling in the lymph nodes for years. If the same virus ever returns, they recognise it within hours instead of days, and it is turned away before you ever feel a thing. That is what recovery actually leaves behind.',
    symptoms: [
      ['Mostly well', 'By day two weeks most people are back to normal, with energy returning over the following days or weeks.'],
      ['Immune memory', 'Memory cells persist for years. The next meeting with this virus ends before symptoms begin — that is vaccination’s trick, and recovery’s gift.'],
    ],
    inside: [
      'Virus cleared; inflammation fully resolved.',
      'Memory B and T cells persist — the standing garrison.',
      'Re-meeting this virus now ends in days, not weeks.',
    ],
  },

  // --- worsening branch ---
  storm: {
    id: 'storm', span: [5.6, 9.5], chapter: 'Days 5–9', branch: 'worsen',
    title: 'Days 5–9 · When the alarm becomes the disease',
    text: 'Around day five, something goes wrong in some people: the immune response stops targeting and starts flooding. Cytokines pour out, more immune cells arrive, more are recruited — a feedback loop with no brake. This is the cytokine storm. The battle is no longer only against the virus; the response itself is now damaging the tissue. In the lungs the air sacs — where oxygen should slip into blood — inflame and fill with fluid, so each breath moves less oxygen. This is the classic “second decline”: the person was turning the corner on day five, and then gets sicker. It is the reason some patients need hospital around day six to ten.',
    symptoms: [
      ['Getting worse after day 5', 'The paradox of severe viral infection: the damage is increasingly your own response, not the virus. Cytokine storm recruits allies faster than tissue can hold.'],
      ['Breathlessness', 'Air sacs inflame and fill with fluid; oxygen saturation drops. Air hunger is the body shouting for more air — this is the emergency sign.'],
      ['Low oxygen, high fever', 'Saturation below ~92% on room air is the threshold where supplemental oxygen becomes part of care; fever spikes with the cytokine flood.'],
    ],
    inside: [
      'Cytokine feedback loop: recruitment begets more recruitment.',
      'Air-blood barrier breaks down; fluid fills the air sacs.',
      'Oxygen saturation falls — hospital care begins around day 6–10.',
    ],
  },
  critical: {
    id: 'critical', span: [9.5, 14.001], chapter: 'Days 9–14', branch: 'worsen',
    title: 'Days 9–14 · The critical phase',
    text: 'Now it is the critical phase, and the story has two more chapters it could become. With supportive care — oxygen, fluids, sometimes drugs to quiet the cytokine flood — the inflammation can be bent back down, the air sacs can clear, and a long convalescence can begin; many people do turn this corner, though recovery here is measured in weeks. Without that support, or in the most dysregulated responses, the damage keeps compounding. This is exactly what hospital intensive care is for: not curing the virus — which the immune system eventually does — but holding the body’s own response steady while it runs its course. The virus, note, is still present at day fourteen; what decides the outcome is the inflammation.',
    symptoms: [
      ['Critical illness', 'Organ support holds the patient while the immune response burns out; the virus itself is usually still being cleared by this point.'],
      ['What care does', 'Oxygen for the fluid-filled air sacs; fluids; sometimes anti-inflammatory drugs to break the cytokine loop. Care buys time — the body does the rest.'],
    ],
    inside: [
      'Supportive care bends the cytokine curve down from day ~11.',
      'The virus is slowly cleared even here — inflammation decides.',
      'Outcome hinges on the response, not on the virus alone.',
    ],
  },

  // --- memory branch (the replay) ---
  memory: {
    id: 'memory', span: [0, 3.2], chapter: 'Re-meeting',
    title: 'The re-meeting · with memory',
    text: 'The same virus, the same dose — but this body has met it before. Memory B cells are already producing antibody, and memory T cells stand ready in the tissue. The virus copies itself for a matter of hours before it is tagged, killed and cleared. No colony is ever established; no alarm beyond a flicker is ever sounded. This is what “recovered” actually bought: not scars, but speed.',
    symptoms: [
      ['No symptoms, or a flicker', 'The response begins before the virus can found a colony. At most: a day of mild tiredness, forgotten by lunchtime.'],
    ],
    inside: [
      'Pre-existing antibodies tag incoming virus within hours.',
      'Memory T cells kill early infections before they spread.',
      'Viral load never rises above a blip — cleared by day 3.',
    ],
  },
  watch: {
    id: 'watch', span: [3.2, 14.001], chapter: 'After',
    title: 'After · the standing garrison',
    text: 'Cleared in three days, and the story simply continues: the garrison stays on watch. Memory persists for years — the reason a second infection is a footnote, not a war. Restart the diary to watch the first meeting again, or switch the ending to see how the same virus can take a different road.',
    symptoms: [
      ['Nothing to report', 'The infection ended before it began. The immune system remembers.'],
    ],
    inside: [
      'Memory B and T cells persist — years of standing watch.',
      'Re-infection now ends in days, usually without symptoms.',
    ],
  },
};

const RECOVER_ORDER = ['exposure', 'innate', 'adaptive', 'turning', 'clearing'];
const WORSEN_ORDER = ['exposure', 'innate', 'adaptive', 'storm', 'critical'];
const MEMORY_ORDER = ['memory', 'watch'];

export function phaseOrder(branch) {
  if (branch === 'worsen') return WORSEN_ORDER;
  if (branch === 'memory') return MEMORY_ORDER;
  return RECOVER_ORDER;
}

export function phaseFor(d, branch) {
  const order = phaseOrder(branch);
  for (const id of order) {
    const [a, b] = P[id].span;
    if (d >= a && d < b) return P[id];
  }
  return P[order[order.length - 1]];
}

export function chaptersFor(branch) {
  return phaseOrder(branch).map((id) => ({ id, label: P[id].chapter, day: P[id].span[0] }));
}

// ---------------------------------------------------------------- endings ---

export function endingFor(branch) {
  if (branch === 'worsen') {
    return {
      title: 'Day 14 · still critical',
      text: 'The virus is being cleared even here — but the response has done the damage, and recovery, if it comes, is measured in weeks of convalescence. This is the branch the diary exists to explain: the same virus, the same days, a different road. Supportive care is what bends the curve.',
      actions: ['restart', 'memory'],
    };
  }
  if (branch === 'memory') {
    return {
      title: 'Cleared in three days',
      text: 'The same virus met a body that remembered it. No colony, no storm, barely a symptom — the garrison held. That is what recovery leaves behind: not scars, but speed.',
      actions: ['restart', 'worsen'],
    };
  }
  return {
    title: 'Day 14 · recovered',
    text: 'Virus cleared, symptoms resolved, and a garrison of memory cells left on watch. The same infection from scratch would now be a footnote. Watch the re-meeting to see what memory buys — or restart to see the road it could have taken instead.',
    actions: ['memory', 'restart'],
  };
}

export const FOOTNOTE =
  'The shape of this story — alarm, countersurge, turning — is the shape of most viral infections. ' +
  'Influenza tells a very similar tale; the players differ, the strategy does not.';