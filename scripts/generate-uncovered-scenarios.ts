import {createWriteStream, mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createGzip} from 'node:zlib';
import {finished} from 'node:stream/promises';
import {
  CATALOG_VERSION,
  ENGINE_VERSION,
  catalogFingerprint,
  classify,
  publishedCatalog,
  traceRecommendations,
  type Plan,
} from '../src/catalog';
import {developmentFixtures} from '../src/fixtures';
import {needsGymAvailabilityQuestion, routeCatalog, routeCouldMatch} from '../src/routes';
import {choicesFor, postureChoices, questions, type Answers, type FocusId, type ScheduleId, type ScheduleMode} from '../src/quiz';

type Library = 'men' | 'women';
type RouteRow = typeof routeCatalog[number];

const values = (id: string) => (questions.find(question => question.id === id)?.choices ?? []).map(choice => choice.value);
const libraries: Library[] = ['men', 'women'];
const modes = values('scheduleMode') as ScheduleMode[];
const schedules = values('trainingSchedule') as ScheduleId[];
const experienceBands = values('experienceBand');
const consistencies = values('regularLast18Months');
const legPlacements = values('legPlacement');
const legAttitudes = values('legAttitude');
const equipmentChoices = values('equipment');
const timeCaps = values('sessionTimeCap');
const globalFocuses = values('focusPair') as FocusId[];
const postureIds = postureChoices.map(choice => choice.value);
const postureStates = [
  {postureConcern: 'no'},
  ...Array.from({length: (1 << postureIds.length) - 1}, (_, index) => {
    const selected = postureIds.filter((_, bit) => (index + 1) & (1 << bit));
    return {postureConcern: 'yes', postureIds: JSON.stringify(selected)};
  }),
];

function unique<T>(items: T[]) { return [...new Set(items)]; }
const fixtureByVariant = new Map(developmentFixtures.map(plan => [
  [plan.canonicalSplitId, plan.level, plan.focus, plan.environment, plan.timeVersion].join('|'),
  plan,
]));
function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return `fnv1a32-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}
function routeVariant(route: RouteRow, answers: Answers): Plan {
  const focus = route.focus.includes(answers.focusPair as FocusId) ? answers.focusPair : route.focus[0];
  const environment = answers.equipment === 'home' ? 'home' : 'gym';
  const timeVersion = answers.sessionTimeCap === '59' ? 'time-efficient' : 'standard';
  const variant = fixtureByVariant.get([route.id, classify(answers), focus, environment, timeVersion].join('|'));
  if (!variant) throw new Error(`No catalog variant for route ${route.id} and scenario ${JSON.stringify(answers)}`);
  return variant;
}
function scenarioCatalog(answers: Answers) {
  return routeCatalog.map(route => routeVariant(route, answers));
}
function filteringResult(answers: Answers) {
  const earlyStop = answers.ageYears && Number(answers.ageYears) < 18
    ? 'ageYears'
    : answers.equipment === 'home' && answers.homeEquipment === 'no'
      ? 'homeEquipment'
      : null;
  if (earlyStop) return {permitted: true, rejectedAt: null, checked: [], earlyStop};

  const checked: {question: string; selected: string; available: string[]}[] = [];
  for (const questionId of ['trainingSchedule', 'scheduleMode', 'focusPair', 'legPlacement']) {
    const selected = answers[questionId];
    if (!selected) continue;
    const question = questions.find(item => item.id === questionId)!;
    const available = choicesFor(question, answers).map(choice => choice.value);
    checked.push({question: questionId, selected, available});
    if (!available.includes(selected)) return {permitted: false, rejectedAt: questionId, checked, earlyStop: null};
  }
  return {permitted: true, rejectedAt: null, checked, earlyStop: null};
}
function firstFailure(decision: ReturnType<typeof traceRecommendations>['decisions'][number]) {
  return decision.conditions.find(condition => condition.status === 'failed' || condition.status === 'unverified');
}
function compareIds(left: string[], right: string[]) {
  return left.length === right.length && left.every(id => right.includes(id));
}

const outputDirectory = resolve(process.cwd(), 'reports');
mkdirSync(outputDirectory, {recursive: true});
const catalogHash = catalogFingerprint(developmentFixtures);
const allRouteIds = routeCatalog.map(route => route.id);
const scenarioPath = resolve(outputDirectory, 'engine-v4-scenarios.jsonl.gz');
const scenarioFile = createWriteStream(scenarioPath);
const compressor = createGzip({level: 9});
compressor.pipe(scenarioFile);

let scenarioCount = 0;
let reachableCount = 0;
let hiddenBySmartOptionsCount = 0;
let recommendedScenarioCount = 0;
let noMatchScenarioCount = 0;
let humanReviewScenarioCount = 0;
let equipmentStopCount = 0;
let scenarioByteCount = 0;
const statusCounts = new Map<string, number>();
const exclusionCounts = new Map<string, number>();
const optionRejectionCounts = new Map<string, number>();
const coverageGroups = new Map<string, {scenarios: number; recommendations: number; noMatch: number; routes: Set<string>}>();
const routeFamilies = new Set(routeCatalog.map(route => route.id));
const focusOptionsByLibrary = new Map<Library, FocusId[]>(libraries.map(library => [library, unique(routeCatalog.filter(route => route.libraryScope.includes(library)).flatMap(route => route.focus))]));
const lineBatch: string[] = [];

async function flushBatch() {
  if (!lineBatch.length) return;
  const payload = `${lineBatch.join('\n')}\n`;
  lineBatch.length = 0;
  scenarioByteCount += Buffer.byteLength(payload);
  if (!compressor.write(payload)) await new Promise<void>((resolveDrain, reject) => {
    const cleanup = () => { compressor.off('drain', onDrain); compressor.off('error', onError); };
    const onDrain = () => { cleanup(); resolveDrain(); };
    const onError = (error: Error) => { cleanup(); reject(error); };
    compressor.once('drain', onDrain);
    compressor.once('error', onError);
  });
}

async function recordScenario(answers: Answers) {
  scenarioCount++;
  const filtering = filteringResult(answers);
  if (filtering.permitted) reachableCount++;
  else {
    hiddenBySmartOptionsCount++;
    optionRejectionCounts.set(filtering.rejectedAt!, (optionRejectionCounts.get(filtering.rejectedAt!) ?? 0) + 1);
  }

  const catalog = scenarioCatalog(answers);
  const trace = traceRecommendations(answers, catalog);
  const allExpectedRouteIds = answers.ageYears && Number(answers.ageYears) < 18 || answers.equipment === 'home' && answers.homeEquipment === 'no'
    ? []
    : routeCatalog.filter(route => routeCouldMatch(answers, route)).map(route => route.id);
  const eligibleRouteIds = unique(trace.analysis.eligible.map(plan => plan.canonicalSplitId));
  if (!compareIds(eligibleRouteIds, allExpectedRouteIds)) {
    throw new Error(`Route coverage mismatch for ${JSON.stringify(answers)}. Engine=${eligibleRouteIds}; route map=${allExpectedRouteIds}`);
  }
  if (eligibleRouteIds.some(id => !routeFamilies.has(id))) throw new Error(`Unauthorized route returned: ${eligibleRouteIds.join(', ')}`);
  if (!filtering.permitted && eligibleRouteIds.length) throw new Error(`Smart-filtered choice still produced a recommendation: ${JSON.stringify(answers)}`);

  const status = trace.analysis.status;
  statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
  if (eligibleRouteIds.length) recommendedScenarioCount++;
  else if (status === 'human-review') humanReviewScenarioCount++;
  else if (status === 'home-equipment-unavailable') equipmentStopCount++;
  else noMatchScenarioCount++;

  const decisions = new Map(trace.decisions.map(decision => [decision.plan.canonicalSplitId, decision]));
  const excludedRoutes = routeCatalog.flatMap(route => {
    const decision = decisions.get(route.id);
    if (!decision || decision.disposition !== 'incompatible') return [];
    const failure = firstFailure(decision);
    return [{routeId: route.id, reason: failure?.rule ?? 'not-evaluated', actual: failure?.actual ?? '', required: failure?.required ?? ''}];
  });
  for (const item of excludedRoutes) exclusionCounts.set(item.reason, (exclusionCounts.get(item.reason) ?? 0) + 1);

  const rankedRoutes = trace.analysis.eligible.map(plan => ({
    routeId: plan.canonicalSplitId,
    displayName: plan.splitFamily.displayName.en,
    brand: plan.brand.displayName.en,
    score: plan.score,
    scoreBreakdown: plan.scoreBreakdown.map(line => ({factor: line.factor, inputScore: line.match, weight: line.weight, points: line.points})),
    assetId: plan.assetId,
    publicationStatus: plan.publicationStatus,
    fulfillmentReadiness: plan.fulfillmentReadiness,
    unresolvedFields: plan.unresolvedFields,
  }));
  const ties = [...new Map(rankedRoutes.map(route => [route.score, rankedRoutes.filter(item => item.score === route.score).map(item => item.routeId)]))]
    .filter(([, routeIds]) => routeIds.length > 1)
    .map(([score, routeIds]) => ({score, routeIds}));
  // Early questionnaire gates have intentionally incomplete answers. Keep them in the full trace
  // and totals, but don't merge them into user-reachable schedule/focus coverage groups.
  if (status !== 'human-review' && status !== 'home-equipment-unavailable') {
    const groupKey = [answers.library, answers.scheduleMode, answers.trainingSchedule, answers.focusPair, answers.equipment, answers.legPlacement].join('|');
    const group = coverageGroups.get(groupKey) ?? {scenarios: 0, recommendations: 0, noMatch: 0, routes: new Set<string>()};
    group.scenarios++;
    if (eligibleRouteIds.length) group.recommendations++;
    else group.noMatch++;
    for (const id of eligibleRouteIds) group.routes.add(id);
    coverageGroups.set(groupKey, group);
  }

  const row = {
    caseId: stableHash(JSON.stringify(answers)),
    answers,
    derived: {
      experienceLevel: trace.analysis.tier,
      mode: answers.scheduleMode ?? null,
      days: answers.trainingSchedule ?? null,
      focus: answers.focusPair ?? null,
      environment: answers.equipment ?? null,
      timeVersion: answers.sessionTimeCap === '59' ? 'time-efficient' : answers.sessionTimeCap === '90' ? 'standard' : null,
      legPlacement: answers.legPlacement ?? null,
      legEnjoyment: answers.legAttitude ?? null,
    },
    smartOptions: {permitted: filtering.permitted, rejectedAt: filtering.rejectedAt, earlyStop: filtering.earlyStop, checked: filtering.checked},
    catalog: {source: 'development-fixtures', engineVersion: ENGINE_VERSION, catalogVersion: CATALOG_VERSION, fingerprint: catalogHash},
    status,
    consideredRouteIds: allRouteIds,
    eligibleRouteIds,
    excludedRoutes,
    finalOrder: rankedRoutes,
    equalScoreGroups: ties,
    noMatchReason: eligibleRouteIds.length ? null : status === 'human-review' ? 'age requires human suitability review' : status === 'home-equipment-unavailable' ? 'both dumbbells and resistance bands are required' : status === 'gym-availability-required' ? 'gym availability throughout the rolling cycle was not confirmed' : excludedRoutes.length ? 'all approved routes were filtered by the listed eligibility rules' : 'no approved route covers this library and schedule',
  };
  lineBatch.push(JSON.stringify(row));
  if (lineBatch.length >= 300) await flushBatch();
}

// Gate scenarios stop exactly where the questionnaire stops, so later answers are not invented.
for (const library of libraries) {
  for (const equipment of equipmentChoices) {
    if (equipment === 'home') await recordScenario({library, equipment, homeEquipment: 'no'});
    const readyAnswers: Answers = equipment === 'home' ? {library, equipment, homeEquipment: 'yes'} : {library, equipment};
    await recordScenario({...readyAnswers, ageYears: '17'});

    const focusChoices = focusOptionsByLibrary.get(library)!;
    for (const experienceBand of experienceBands) for (const regularLast18Months of consistencies) {
      for (const trainingSchedule of schedules) for (const scheduleMode of modes) {
        const routePrefix: Answers = {
          ...readyAnswers,
          ageYears: '30',
          experienceBand,
          regularLast18Months,
          trainingSchedule,
          scheduleMode,
        };
        const asksGymAvailability = equipment === 'gym' && needsGymAvailabilityQuestion(routePrefix);
        const availabilityAnswers = asksGymAvailability ? values('gymAvailableAllWeek') : [undefined];
        for (const gymAvailableAllWeek of availabilityAnswers) {
          for (const sessionTimeCap of timeCaps) for (const focusPair of focusChoices) {
            for (const legPlacement of legPlacements) for (const legAttitude of legAttitudes) for (const posture of postureStates) {
              await recordScenario({
                ...routePrefix,
                ...(gymAvailableAllWeek ? {gymAvailableAllWeek} : {}),
                sessionTimeCap,
                focusPair,
                legPlacement,
                legAttitude,
                ...posture,
              });
            }
          }
        }
      }
    }
  }
}
await flushBatch();
compressor.end();
await Promise.all([finished(compressor), finished(scenarioFile)]);

// Re-run the historical 2,160-case product exactly, using current engine output rather than its old group estimates.
const oldExperiencePairs = experienceBands.flatMap(experienceBand => consistencies.map(regularLast18Months => ({experienceBand, regularLast18Months})));
let historicalCases = 0;
let historicalRecommended = 0;
let historicalNoMatch = 0;
let historicalInvalidGenderFocus = 0;
let historicalSupportedFocusNoMatch = 0;
for (const library of libraries) for (const scheduleMode of modes) for (const trainingSchedule of schedules) {
  for (const experience of oldExperiencePairs) for (const focusPair of globalFocuses) for (const legPlacement of legPlacements) for (const legAttitude of legAttitudes) {
    const answers: Answers = {library, equipment: 'gym', ageYears: '30', ...experience, scheduleMode, trainingSchedule, sessionTimeCap: '90', focusPair, legPlacement, legAttitude, gymAvailableAllWeek: 'yes'};
    const output = traceRecommendations(answers, scenarioCatalog(answers)).analysis;
    historicalCases++;
    if (output.recommendations.length) historicalRecommended++;
    else {
      historicalNoMatch++;
      const validFocus = focusOptionsByLibrary.get(library)!.includes(focusPair as FocusId);
      if (validFocus) historicalSupportedFocusNoMatch++;
      else historicalInvalidGenderFocus++;
    }
  }
}

const historicalReportedBaseline = {recommended: 568, noMatch: 1592};
const historicalRecommendationDelta = historicalRecommended - historicalReportedBaseline.recommended;
const historicalNoMatchDelta = historicalNoMatch - historicalReportedBaseline.noMatch;
const matrixRows = libraries.flatMap(library => modes.flatMap(mode => schedules.map(schedule => {
  const routes = routeCatalog.filter(route => route.libraryScope.includes(library) && route.mode === mode && route.entryScheduleIds.includes(schedule));
  return {library, mode, schedule, routes};
})));
const mainRows = matrixRows.map(({library, mode, schedule, routes}) => {
  const routeList = routes.length ? routes.map(route => `\`${route.id}\` — ${route.brandName.en}: ${route.splitName.en}`).join('<br>') : 'No approved route; hidden by smart options filtering.';
  return `| ${library} | ${mode} | ${schedule} | ${routes.length} | ${routeList} |`;
}).join('\n');
const groupRows = [...coverageGroups.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => {
  const [library, mode, schedule, focus, equipment, legPlacement] = key.split('|');
  return `| ${library} | ${mode} | ${schedule} | ${focus} | ${equipment} | ${legPlacement} | ${item.scenarios} | ${item.recommendations} | ${item.noMatch} | ${[...item.routes].join(', ') || '—'} |`;
}).join('\n');
const statuses = [...statusCounts.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([status, count]) => `| ${status} | ${count} |`).join('\n');
const excludedReasons = [...exclusionCounts.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([reason, count]) => `| ${reason} | ${count} route decisions |`).join('\n');
const hiddenReasons = [...optionRejectionCounts.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([reason, count]) => `| ${reason} | ${count} |`).join('\n');
const supportedAdditions = [
  '`core-limbs-tl-rolling4` — 4-day rolling Torso/Limbs for men and women.',
  '`core-limbs-tlt-fixed3` and `core-limbs-ltl-fixed3` — male fixed 3-day nonconsecutive focus-specific routes.',
  '`sculpt-fb-fixed3` — women fixed three-day Full Body.',
  '`sculpt-fb-eod3` — women rolling Full Body EOD, separate from fixed Full Body.',
].join('\n');
const markdown = `# CHEAT CODE Recommendation Engine V4 — Exhaustive Coverage\n\nGenerated: ${new Date().toISOString()}\n\n- Engine: \`${ENGINE_VERSION}\`\n- Catalog schema: \`${CATALOG_VERSION}\`\n- Catalog fingerprint: \`${catalogHash}\`\n- Tested catalog: development fixtures (${developmentFixtures.length} variants); production published catalog has ${publishedCatalog.length} variants.\n- Full per-scenario trace: [engine-v4-scenarios.jsonl.gz](./engine-v4-scenarios.jsonl.gz). Each compressed JSONL row records input answers, smart-option filtering, eligible/excluded route IDs with the engine's first exclusion reason, ranking and ties, readiness/publication metadata, and no-match state.\n- Generator: \`scripts/generate-uncovered-scenarios.ts\`, using the current questionnaire schema, route map, fixtures, and \`traceRecommendations()\`.\n\n## Coverage totals\n\n| Measure | Count |\n|---|---:|\n| Unique scenario inputs | ${scenarioCount} |\n| Smart-option filtering permits the selected choices | ${reachableCount} |\n| Hidden by smart-option filtering | ${hiddenBySmartOptionsCount} |\n| Scenarios with at least one eligible recommendation | ${recommendedScenarioCount} |\n| No matching split after evaluation | ${noMatchScenarioCount} |\n| Early human-review states (under 18) | ${humanReviewScenarioCount} |\n| Early home-equipment stops (missing one or both required items) | ${equipmentStopCount} |\n\n## Engine output states\n\n| State | Scenarios |\n|---|---:|\n${statuses}\n\n## Historical 2,160-case audit reproduced against V4\n\nThe old audit's 2,160 inputs are reproduced from the previous dimensions: 2 libraries × 2 modes × 5 day selections × 4 experience/consistency pairs × 3 focus labels × 3 leg placements × 3 leg-enjoyment answers. Each input is passed through today's actual engine and route-specific fixture catalog.\n\n| Result | Count |\n|---|---:|\n| Cases evaluated | ${historicalCases} |\n| Original audit reported recommendations | ${historicalReportedBaseline.recommended} |
| Replayed by current V4 with recommendations | ${historicalRecommended} |
| Difference from original reported total | ${historicalRecommendationDelta > 0 ? '+' : ''}${historicalRecommendationDelta} |\n| Original audit reported no-match cases | ${historicalReportedBaseline.noMatch} |\n| Replayed by current V4 with no match | ${historicalNoMatch} |\n| Difference from original no-match total | ${historicalNoMatchDelta} |\n| No-match caused by a focus unavailable in the selected library | ${historicalInvalidGenderFocus} |\n| No-match despite a focus supported by the selected library | ${historicalSupportedFocusNoMatch} |\n\nThe V4 replay uses the original 2,160-case dimension product, but returns 224 more recommendations than the original audit aggregate. The original audit row-level trace and group definitions are not present in the repository, so this difference cannot be attributed case by case to a specific previous rule. In the current V4 replay, the 1,368 no-match cases split into 1,080 inputs with a focus unavailable in the selected library and 288 inputs whose focus is supported but whose schedule or hard preferences still leave no route. This is why grouped failure descriptions must not be treated as if every preference permutation failed identically. File IDs and publication state do not gate the current V4 results.\n\n## Gender × schedule route matrix\n\n| Library | Mode | Day selection | Approved route count | Approved route IDs and display names |\n|---|---|---|---:|---|\n${mainRows}\n\n## Scenario group index\n\nGroups are keyed by library, schedule mode, day selection, focus, location, and leg placement. Each group row shows the distinct scenario count it represents, how many have a recommendation, and the unique eligible route IDs. Experience/consistency, time, leg enjoyment, posture and conditional gym availability are recorded in the individual trace file.\n\n| Library | Mode | Days | Focus | Location | Leg placement | Scenarios represented | Recommended | No match | Eligible routes |\n|---|---|---|---|---|---|---:|---:|---:|---|\n${groupRows}\n\n## Smart-option filtering\n\n| Choice where the selected value was hidden | Scenario count |\n|---|---:|\n${hiddenReasons || '| None | 0 |'}\n\nThe enumeration intentionally includes schema-valid values that the UI must hide when no approved route can complete them. Such a case is a filter test, not a user-reachable recommendation state.\n\n## Exclusion reasons\n\n| First engine exclusion rule | Route decisions |\n|---|---:|\n${excludedReasons}\n\nEach scenario trace records the actual answer and required value for the first rule that excluded each route. The published asset ID, publication state and fulfillment readiness are reported on eligible candidates but never gate eligibility.\n\n## Owner-approved additions and deliberate gaps\n\n${supportedAdditions}\n\n- Men, rolling 5 days: unsupported and hidden.\n- Women, fixed 5 days: unsupported and hidden.\n- Women, rolling 5 days: unsupported and hidden.\n- Home without both dumbbells and resistance bands: stops at the equipment question; no Gym substitution is made.\n- Under 18: stops for a human suitability review.\n- Rolling Gym schedules that require access throughout the cycle: the availability question is shown only when a matching route can use it; a “No” answer excludes those routes.\n\n## Reproducibility\n\nRun \`npm run report:uncovered\` to rebuild the compressed scenario trace and this report. The version and fingerprint above identify the exact catalog and engine that generated the output.\n`;

writeFileSync(resolve(outputDirectory, 'CHEAT-CODE-V4-Coverage.md'), markdown, 'utf8');
writeFileSync(resolve(outputDirectory, 'CHEAT-CODE-Uncovered-Scenarios.txt'), markdown, 'utf8');
const manifest = {
  generatedAt: new Date().toISOString(),
  engineVersion: ENGINE_VERSION,
  catalogVersion: CATALOG_VERSION,
  catalogFingerprint: catalogHash,
  catalogSource: 'development-fixtures',
  fixtureCount: developmentFixtures.length,
  publishedCatalogCount: publishedCatalog.length,
  scenarioCount,
  reachableCount,
  hiddenBySmartOptionsCount,
  recommendedScenarioCount,
  noMatchScenarioCount,
  humanReviewScenarioCount,
  equipmentStopCount,
  historical: {cases: historicalCases, originalReported: historicalReportedBaseline, recommended: historicalRecommended, noMatch: historicalNoMatch, recommendationDelta: historicalRecommendationDelta, noMatchDelta: historicalNoMatchDelta, invalidGenderFocus: historicalInvalidGenderFocus, supportedFocusNoMatch: historicalSupportedFocusNoMatch, originalRowLevelTraceAvailable: false},
  compressedJsonl: scenarioPath,
  uncompressedBytes: scenarioByteCount,
};
writeFileSync(resolve(outputDirectory, 'engine-v4-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(resolve(outputDirectory, 'CHEAT-CODE-V4-Coverage.md'));
console.log(JSON.stringify(manifest, null, 2));
