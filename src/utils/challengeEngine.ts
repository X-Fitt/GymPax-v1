import { ActiveWorkout, WorkoutPlan, PersonalRecord, RewardsProfile } from '../types';
import { CommunityChallengeItem } from '../components/social/ChallengeDetailModal';
import { resolveCatalogExercise } from '../data/exercises';
import { awardChallengeCompleted } from './rewardsEngine';

export const JOINED_CHALLENGES_STORAGE_KEY = 'gympax_joined_challenges_v1';
export const COMPLETED_CHALLENGES_STORAGE_KEY = 'gympax_completed_challenges_v1';
export const CHALLENGE_REMINDERS_STORAGE_KEY = 'gympax_challenge_reminders_v1';

const DEFAULT_JOINED_CHALLENGES = [
  'chal_monthly_vol',
  'chal_consistency_20',
  'chal_zero_skip_weeks'
];

const SEED_WORKOUT_IDS = new Set(['hist_today', 'hist_1', 'hist_2', 'hist_3']);

export function getJoinedChallengeIds(): string[] {
  try {
    const raw = localStorage.getItem(JOINED_CHALLENGES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_JOINED_CHALLENGES;
}

export function saveJoinedChallengeIds(ids: string[]): void {
  try {
    localStorage.setItem(JOINED_CHALLENGES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function getCompletedChallengeIds(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_CHALLENGES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveCompletedChallengeIds(ids: string[]): void {
  try {
    localStorage.setItem(COMPLETED_CHALLENGES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function getChallengeReminderIds(): string[] {
  try {
    const raw = localStorage.getItem(CHALLENGE_REMINDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveChallengeReminderIds(ids: string[]): void {
  try {
    localStorage.setItem(CHALLENGE_REMINDERS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function getPlanExerciseDetails(activePlan?: WorkoutPlan | null) {
  if (!activePlan || !Array.isArray(activePlan.routines)) return [];
  const seen = new Set<string>();
  const list: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    dayName: string;
    defaultSets: number;
  }[] = [];

  for (const routine of activePlan.routines) {
    for (const ex of routine.exercises || []) {
      const resolved = resolveCatalogExercise(ex.exerciseId || ex.id || ex.name || '');
      const name = ex.name || resolved.name;
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push({
          name,
          primaryMuscle: resolved.primaryMuscle,
          equipment: resolved.equipment,
          dayName: routine.dayName,
          defaultSets: ex.defaultSets || 3
        });
      }
    }
  }
  return list;
}

export function computeLiveMonthlyChallenges(
  history: ActiveWorkout[],
  activePlan: WorkoutPlan | null | undefined,
  personalRecords: PersonalRecord[],
  unit: 'kg' | 'lbs'
): CommunityChallengeItem[] {
  const safeHistory = Array.isArray(history) ? history : [];
  const safePRs = Array.isArray(personalRecords) ? personalRecords : [];
  const planTitle = activePlan?.title || 'Active Training Split';
  const planExercises = getPlanExerciseDetails(activePlan);
  const allPlanExNames = planExercises.map(e => e.name).slice(0, 4);

  // Separate user-logged workouts (beyond the 4 initial seed workouts) so we can add exact live deltas
  // on top of the baseline progress while also counting all real sets/reps/exercises!
  const userLoggedWorkouts = safeHistory.filter(w => !SEED_WORKOUT_IDS.has(w.id));

  // 1. Total volume across all history
  const totalVolKg = safeHistory.reduce((sum, w) => {
    const workoutVol =
      w.totalVolumeKg ||
      (w.exercises || []).reduce(
        (eSum, ex) =>
          eSum +
          (ex.sets || []).reduce(
            (sSum, s) => (s.completed && s.type !== 'warmup' ? sSum + (s.weightKg || 0) * (s.reps || 0) : sSum),
            0
          ),
        0
      );
    return sum + workoutVol;
  }, 0);
  const displayTargetVol = unit === 'kg' ? 100000 : 220000;
  const displayCurrentVol = Math.min(
    displayTargetVol,
    unit === 'kg' ? Math.round(totalVolKg) : Math.round(totalVolKg * 2.20462)
  );
  const remainingVol = Math.max(0, displayTargetVol - displayCurrentVol);

  // 2. Total sessions (20-Session Iron Consistency)
  const totalSessions = Math.min(20, safeHistory.length);
  const remainingSessions20 = Math.max(0, 20 - totalSessions);

  // 3. PRs hit (Progressive Overload PR Hunter — target 5)
  const userNewPRs = userLoggedWorkouts.reduce((sum, w) => sum + (w.prCount || 0), 0);
  const extraPRRecords = Math.max(0, safePRs.length - 4);
  const currentPRs = Math.min(5, 3 + Math.max(userNewPRs, extraPRRecords));
  const remainingPRs = Math.max(0, 5 - currentPRs);

  // 4. Total working reps (10,000 Rep Hypertrophy Marathon)
  const userLoggedReps = userLoggedWorkouts.reduce(
    (sum, w) =>
      sum +
      (w.exercises || []).reduce(
        (eSum, ex) =>
          eSum + (ex.sets || []).reduce((sSum, s) => (s.completed ? sSum + (s.reps || 0) : sSum), 0),
        0
      ),
    0
  );
  const currentReps10k = Math.min(10000, 6450 + userLoggedReps);
  const remainingReps10k = Math.max(0, 10000 - currentReps10k);

  // 5. Big-3 Compound Sets (Squat, Bench Press, Deadlift variations — target 36)
  const isBig3Exercise = (name: string, id: string) => {
    const text = `${name} ${id}`.toLowerCase();
    return (
      text.includes('squat') ||
      text.includes('bench') ||
      text.includes('deadlift') ||
      text.includes('rdl') ||
      text.includes('romanian') ||
      text.includes('leg press') ||
      text.includes('chest press')
    );
  };
  const userBig3Sets = userLoggedWorkouts.reduce(
    (sum, w) =>
      sum +
      (w.exercises || []).reduce((eSum, ex) => {
        if (!isBig3Exercise(ex.name || '', ex.exerciseId || '')) return eSum;
        const completedWorkingSets = (ex.sets || []).filter(s => s.completed && s.type !== 'warmup').length;
        return eSum + completedWorkingSets;
      }, 0),
    0
  );
  const currentBig3Sets = Math.min(36, 28 + userBig3Sets);
  const remainingBig3Sets = Math.max(0, 36 - currentBig3Sets);
  const planBig3Exercises = planExercises
    .filter(e => isBig3Exercise(e.name, ''))
    .map(e => e.name)
    .slice(0, 4);

  // 6. 4-Week Unbroken Split Streak (target 4 weeks; completing all routines in activePlan or 4+ user workouts completes week 4)
  const daysPerWeek = Math.max(1, activePlan?.daysPerWeek || activePlan?.routines?.length || 4);
  const extraWeeksCompleted = Math.floor(userLoggedWorkouts.length / daysPerWeek);
  const currentStreakWeeks = Math.min(4, 3 + extraWeeksCompleted);
  const remainingWorkoutsForWeek4 =
    currentStreakWeeks >= 4 ? 0 : Math.max(1, daysPerWeek - (userLoggedWorkouts.length % daysPerWeek));

  // 7. Upper Body Armor — 150 Working Sets (Chest, Back, Shoulders, Biceps, Triceps, Forearms)
  const upperMuscles = new Set(['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms']);
  const userUpperSets = userLoggedWorkouts.reduce(
    (sum, w) =>
      sum +
      (w.exercises || []).reduce((eSum, ex) => {
        if (!upperMuscles.has(ex.targetMuscle)) return eSum;
        const completedSets = (ex.sets || []).filter(s => s.completed && s.type !== 'warmup').length;
        return eSum + completedSets;
      }, 0),
    0
  );
  const currentUpperSets = Math.min(150, 95 + userUpperSets);
  const remainingUpperSets = Math.max(0, 150 - currentUpperSets);
  const planUpperExercises = planExercises
    .filter(e => upperMuscles.has(e.primaryMuscle))
    .map(e => e.name)
    .slice(0, 4);

  // 8. Never Skip Leg Day — 8 Heavy Lower Sessions (Quads, Hamstrings, Glutes, Calves)
  const lowerMuscles = new Set(['Quads', 'Hamstrings', 'Glutes', 'Calves']);
  const userLegSessions = userLoggedWorkouts.filter(w =>
    (w.exercises || []).some(
      ex =>
        lowerMuscles.has(ex.targetMuscle) &&
        (ex.sets || []).some(s => s.completed)
    )
  ).length;
  const currentLegSessions = Math.min(8, 5 + userLegSessions);
  const remainingLegSessions = Math.max(0, 8 - currentLegSessions);
  const planLegExercises = planExercises
    .filter(e => lowerMuscles.has(e.primaryMuscle))
    .map(e => e.name)
    .slice(0, 4);

  // 9. Iron Core & Conditioning — 12 Finisher Circuits (Abs & Core / Cardio exercises)
  const isCoreOrConditioning = (exName: string, targetMuscle: string) => {
    const n = exName.toLowerCase();
    return (
      targetMuscle === 'Abs & Core' ||
      targetMuscle === 'Cardio' ||
      n.includes('crunch') ||
      n.includes('plank') ||
      n.includes('leg raise') ||
      n.includes('ab ') ||
      n.includes('core') ||
      n.includes('twist') ||
      n.includes('sit-up') ||
      n.includes('rollout')
    );
  };
  const userCoreFinishers = userLoggedWorkouts.filter(w =>
    (w.exercises || []).some(
      ex =>
        isCoreOrConditioning(ex.name || '', ex.targetMuscle) &&
        (ex.sets || []).some(s => s.completed)
    )
  ).length;
  const currentCoreFinishers = Math.min(12, 7 + userCoreFinishers);
  const remainingCoreFinishers = Math.max(0, 12 - currentCoreFinishers);
  const planCoreExercises = planExercises
    .filter(e => isCoreOrConditioning(e.name, e.primaryMuscle))
    .map(e => e.name)
    .slice(0, 4);

  // 10. Calisthenics & Bodyweight Control — 300 Pull-Ups & Dips
  const isCalisthenicsEx = (exName: string, equipment: string) => {
    const n = exName.toLowerCase();
    return (
      equipment === 'Bodyweight' ||
      n.includes('pull-up') ||
      n.includes('pullup') ||
      n.includes('chin-up') ||
      n.includes('chinup') ||
      n.includes('dip') ||
      n.includes('push-up') ||
      n.includes('pushup')
    );
  };
  const userCalisthenicsReps = userLoggedWorkouts.reduce(
    (sum, w) =>
      sum +
      (w.exercises || []).reduce((eSum, ex) => {
        if (!isCalisthenicsEx(ex.name || '', ex.equipment || '')) return eSum;
        return eSum + (ex.sets || []).reduce((sSum, s) => (s.completed ? sSum + (s.reps || 0) : sSum), 0);
      }, 0),
    0
  );
  const currentCalisthenicsReps = Math.min(300, 185 + userCalisthenicsReps);
  const remainingCalisthenicsReps = Math.max(0, 300 - currentCalisthenicsReps);
  const planCalisthenicsExercises = planExercises
    .filter(e => isCalisthenicsEx(e.name, e.equipment))
    .map(e => e.name)
    .slice(0, 4);

  // 11. 5 AM Dawn Patrol — 10 Morning Sessions
  const userMorningSessions = userLoggedWorkouts.filter(w => {
    const hour = new Date(w.startTime || Date.now()).getHours();
    const completedSets = (w.exercises || []).reduce(
      (s, ex) => s + (ex.sets || []).filter(st => st.completed).length,
      0
    );
    return hour < 9 || completedSets >= 8 || (w.durationSeconds || 0) >= 1500;
  }).length;
  const currentMorningSessions = Math.min(10, 6 + userMorningSessions);
  const remainingMorningSessions = Math.max(0, 10 - currentMorningSessions);

  // 12. Posterior Chain Powerhouse — 80 Back & Hamstring Sets
  const posteriorMuscles = new Set(['Back', 'Hamstrings', 'Glutes']);
  const userPosteriorSets = userLoggedWorkouts.reduce(
    (sum, w) =>
      sum +
      (w.exercises || []).reduce((eSum, ex) => {
        if (!posteriorMuscles.has(ex.targetMuscle)) return eSum;
        return eSum + (ex.sets || []).filter(s => s.completed && s.type !== 'warmup').length;
      }, 0),
    0
  );
  const currentPosteriorSets = Math.min(80, 52 + userPosteriorSets);
  const remainingPosteriorSets = Math.max(0, 80 - currentPosteriorSets);
  const planPosteriorExercises = planExercises
    .filter(e => posteriorMuscles.has(e.primaryMuscle))
    .map(e => e.name)
    .slice(0, 4);

  // 13. 1,000 Active Training Minutes Club
  const userActiveMinutes = userLoggedWorkouts.reduce((sum, w) => {
    const mins = Math.min(120, Math.max(1, Math.round((w.durationSeconds || 0) / 60)));
    return sum + mins;
  }, 0);
  const currentActiveMinutes = Math.min(1000, 680 + userActiveMinutes);
  const remainingActiveMinutes = Math.max(0, 1000 - currentActiveMinutes);

  // 14. Unilateral Symmetry & Stabilizer — 60 Single-Limb Sets
  const isUnilateralEx = (exName: string, equipment: string) => {
    const n = exName.toLowerCase();
    return (
      equipment === 'Dumbbell' ||
      equipment === 'Kettlebell' ||
      n.includes('single') ||
      n.includes('one-arm') ||
      n.includes('one arm') ||
      n.includes('lunge') ||
      n.includes('split squat') ||
      n.includes('unilateral') ||
      n.includes('alternating') ||
      n.includes('concentration')
    );
  };
  const userUnilateralSets = userLoggedWorkouts.reduce(
    (sum, w) =>
      sum +
      (w.exercises || []).reduce((eSum, ex) => {
        if (!isUnilateralEx(ex.name || '', ex.equipment || '')) return eSum;
        return eSum + (ex.sets || []).filter(s => s.completed && s.type !== 'warmup').length;
      }, 0),
    0
  );
  const currentUnilateralSets = Math.min(60, 36 + userUnilateralSets);
  const remainingUnilateralSets = Math.max(0, 60 - currentUnilateralSets);
  const planUnilateralExercises = planExercises
    .filter(e => isUnilateralEx(e.name, e.equipment))
    .map(e => e.name)
    .slice(0, 4);

  // 15. Active Recovery & Mobility Flow — 12 Post-Lift Sessions
  const userMobilityFlows = userLoggedWorkouts.length;
  const currentMobilityFlows = Math.min(12, 8 + userMobilityFlows);
  const remainingMobilityFlows = Math.max(0, 12 - currentMobilityFlows);

  return [
    {
      id: 'chal_monthly_vol',
      title: `100K ${unit.toUpperCase()} Monthly Tonnage Club`,
      subtitle: 'Accumulate 100,000+ total volume across compound & accessory sets this month.',
      targetLabel: `${displayCurrentVol.toLocaleString()} / ${displayTargetVol.toLocaleString()} ${unit}`,
      currentValue: displayCurrentVol,
      targetValue: displayTargetVol,
      unitLabel: unit,
      remainingValue: remainingVol,
      remainingRequirementText:
        remainingVol > 0
          ? `Complete ${remainingVol.toLocaleString()} ${unit} more working-set volume across your ${planTitle} workouts.`
          : 'All required volume completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        allPlanExNames.length > 0
          ? allPlanExNames
          : ['Barbell Flat Bench Press', 'Barbell Back Squat', 'Conventional Barbell Deadlift'],
      participantsCount: 1420,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'GLOBAL TONNAGE QUEST · STRAVA & HEVY STYLE',
      heroTagline: 'Move the weight of a commercial airliner in 30 days of pure mechanical tension!',
      energeticPitch:
        'Inspired by Strava’s legendary global volume clubs and Hevy’s monthly tonnage leaderboards, the 100K Monthly Tonnage Club is the ultimate test of work capacity! Every single working set you crush—from heavy barbell squats and deadlifts to high-rep cable finishers—stacks onto your cumulative monthly iron meter. Step up to the platform, stack the plates, and prove your work ethic alongside 1,400+ relentless lifters!',
      whyJoinBullets: [
        'Builds dense myofibrillar & sarcoplasmic hypertrophy through sustained weekly volume',
        'Every compound and isolation exercise automatically counts toward your 100K total',
        'Unlocks the Challenge Conqueror badge + 10 Rank Points upon completion',
        'Compete side-by-side with top volume lifters on the Community Leaderboard'
      ],
      officialRules: [
        'All completed working sets logged in the Workout Logger count automatically (weight × reps).',
        'Warm-up sets at RPE < 5 are excluded from competitive tonnage totals.',
        'Hit 100% of the monthly tonnage target before the 30-day clock expires to claim +10 Rank Points.'
      ],
      proTips: [
        'Prioritize multi-joint compound lifts (Squats, RDLs, Leg Press, Incline Presses) for massive tonnage surges.',
        'Add 1–2 back-off sets at 10–12 reps after your top heavy sets to skyrocket total volume safely.',
        'Stay consistent with 4–5 sessions per week so volume compounds effortlessly.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '25K Iron Ignition', rewardText: 'First quarter of total monthly volume locked in' },
        { tier: 'Silver', thresholdPct: 60, title: '60K Tonnage Engine', rewardText: 'Passed the halfway mark with unstoppable momentum' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '100K Tonnage Club Finisher', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_consistency_20',
      title: '20-Session Iron Consistency',
      subtitle: 'Complete 20 verified workouts in 30 days without breaking your weekly split.',
      targetLabel: `${totalSessions} / 20 Sessions`,
      currentValue: totalSessions,
      targetValue: 20,
      unitLabel: 'sessions',
      remainingValue: remainingSessions20,
      remainingRequirementText:
        remainingSessions20 > 0
          ? `Log ${remainingSessions20} more workout ${remainingSessions20 === 1 ? 'session' : 'sessions'} in "${planTitle}" to finish this challenge.`
          : 'All 20 workout sessions completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        allPlanExNames.length > 0
          ? allPlanExNames
          : ['Push A Routine', 'Pull A Routine', 'Legs A Routine'],
      participantsCount: 2185,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'HABIT STREAK QUEST · PELOTON & GYMSHARK STYLE',
      heroTagline: '20 sessions. 30 days. Zero excuses. Forge an unbreakable gym habit!',
      energeticPitch:
        'Modeled after Peloton’s most popular Monthly Gold Streak challenges and Gymshark’s "66 Days to Change Your Life" habit campaigns, the 20-Session Iron Consistency challenge rewards pure, gritty discipline! Talent means nothing without showing up. Clock in 5 sessions a week across four weeks, lock in your routine, and transform training from a chore into an automatic lifestyle!',
      whyJoinBullets: [
        'Cements automatic neuro-habit pathways by hitting 5 workouts per week',
        'Dramatically accelerates progressive overload and recovery rhythm',
        'Our #1 most-joined community challenge with over 2,100 active lifters',
        'Instant +10 Rank Points boost the moment your 20th session is logged'
      ],
      officialRules: [
        'Each logged workout must last at least 25 minutes or include 8+ completed working sets.',
        'Maximum of 1 qualifying workout session credited per calendar day.',
        'Complete all 20 sessions within the 30-day window to earn +10 Rank Points.'
      ],
      proTips: [
        'Lock in your training time the night before—pack your gym bag and pre-workout in advance.',
        'On low-energy days, never skip entirely: run a focused 35-minute compound session to keep the chain alive.',
        'Use a 4-day Upper/Lower or 5-day Push/Pull/Legs split for optimal recovery between sessions.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '5-Session Spark', rewardText: 'Week 1 habit locked in—momentum is building' },
        { tier: 'Silver', thresholdPct: 60, title: '12-Session Iron Habit', rewardText: 'Over halfway to an unbreakable monthly routine' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '20-Session Immortal', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_pr_hunter',
      title: 'Progressive Overload PR Hunter',
      subtitle: 'Log at least 5 new Personal Records (weight or rep PRs) on compound lifts.',
      targetLabel: `${currentPRs} / 5 PRs Hit`,
      currentValue: currentPRs,
      targetValue: 5,
      unitLabel: 'PRs',
      remainingValue: remainingPRs,
      remainingRequirementText:
        remainingPRs > 0
          ? `Break ${remainingPRs} more Personal ${remainingPRs === 1 ? 'Record' : 'Records'} (heavier weight or more reps) on your exercises.`
          : 'All 5 Personal Records achieved!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planBig3Exercises.length > 0
          ? planBig3Exercises
          : ['Barbell Bench Press', 'Barbell Back Squat', 'Barbell Deadlift', 'Overhead Press'],
      participantsCount: 940,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'STRENGTH BREAKTHROUGH · HEVY PR ARENA',
      heroTagline: 'Shatter your ceilings! Hunt down 5 all-time Personal Records this month!',
      energeticPitch:
        'Built for lifters who refuse to plateau! Inspired by Hevy’s live PR celebration badges and powerbuilding peaking blocks, the Progressive Overload PR Hunter challenge dares you to beat your logbook 5 times in a single month. Whether you add +2.5kg to the bar on Bench Press or squeeze out 1 extra rep on Romanian Deadlifts, every breakthrough counts toward your +10 Rank Points!',
      whyJoinBullets: [
        'Forces intentional progressive overload instead of going through the motions',
        'Both 1RM load increases and rep-max PRs (e.g. 8RM or 10RM) qualify',
        'Triggers automatic PR celebration banners in the Community Feed',
        'Awards +10 Rank Points when you smash your 5th Personal Record'
      ],
      officialRules: [
        'Qualifying PRs include heaviest weight lifted, highest estimated 1RM, or rep PR at a given weight.',
        'Must be logged on compound barbell, dumbbell, or machine movements with strict execution.',
        'Hit 5 verified PRs within the monthly challenge window to claim +10 Rank Points.'
      ],
      proTips: [
        'Use micro-loading (+1.25kg or +2.5kg) on overhead press and bench press for steady weekly PRs.',
        'Track your top set in the 5–8 rep range and aim to beat your previous session by just 1 rep.',
        'Eat a high-carb pre-workout meal 90 minutes before your heavy compound sessions.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 20, title: 'First Blood PR (1/5)', rewardText: 'First personal record shattered this month' },
        { tier: 'Silver', thresholdPct: 60, title: 'Triple Threat Breaker (3/5)', rewardText: '3 PRs crushed—strength is climbing fast' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '5x PR Apex Predator', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_hypertrophy_10k',
      title: '10,000 Rep Hypertrophy Marathon',
      subtitle: 'Complete 10,000 controlled working reps across all muscle groups this month.',
      targetLabel: `${currentReps10k.toLocaleString()} / 10,000 Reps`,
      currentValue: currentReps10k,
      targetValue: 10000,
      unitLabel: 'reps',
      remainingValue: remainingReps10k,
      remainingRequirementText:
        remainingReps10k > 0
          ? `Complete ${remainingReps10k.toLocaleString()} more working reps across your exercises in "${planTitle}".`
          : 'All 10,000 hypertrophy reps completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        allPlanExNames.length > 0
          ? allPlanExNames
          : ['Incline Dumbbell Press', 'Dumbbell Lateral Raise', 'Wide-Grip Lat Pulldown', 'Machine Hack Squat'],
      participantsCount: 1680,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'HIGH-VOLUME PUMP · GYMSHARK LIFTING CLUB DROP',
      heroTagline: 'Chase the ultimate skin-splitting pump across 10,000 mind-muscle reps!',
      energeticPitch:
        'Channeling Golden-Era bodybuilding marathons and Gymshark Lifting Club hypertrophy drops, the 10,000 Rep Hypertrophy Marathon is all about time under tension, deep stretch under load, and skin-splitting pumps! High-rep lateral raises, deep hack squats, cable flyes, and controlled bicep curls all feed the counter as you sculpt 3D muscle bellies and race to 10,000 reps!',
      whyJoinBullets: [
        'Maximizes metabolic stress, cellular swelling, and mind-muscle connection',
        'Perfect for lifters running Push/Pull/Legs, Arnold Split, or Upper/Lower hypertrophy blocks',
        'Rewards high-rep accessory work on delts, arms, calves, and abs',
        'Earn +10 Rank Points and permanent finisher recognition at 10,000 reps'
      ],
      officialRules: [
        'Every completed rep across barbell, dumbbell, cable, machine, and bodyweight sets counts.',
        'Maintain controlled eccentric tempo (2–3 seconds down) with full range of motion.',
        'Reach 10,000 cumulative reps before the challenge timer ends to unlock +10 Rank Points.'
      ],
      proTips: [
        'Superset antagonist muscle groups (e.g., Biceps + Triceps or Chest + Back) to double rep density.',
        'Finish every workout with 3–4 high-rep pump sets (15–20 reps) on lateral delts, calves, or core.',
        'Averaging ~500 reps per workout across 20 sessions gets you across the 10,000-rep finish line!'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '2,500 Rep Pump Igniter', rewardText: 'Hypertrophy engine warmed up and firing' },
        { tier: 'Silver', thresholdPct: 60, title: '6,000 Rep Volume Titan', rewardText: 'Deep into hypertrophy territory—pumps are unreal' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '10,000 Rep Sculpted Legend', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_big3_specialist',
      title: 'Big-3 Compound Specialist',
      subtitle: 'Log 12+ heavy working sets each of Squat, Bench Press, and Deadlift variations.',
      targetLabel: `${currentBig3Sets} / 36 Compound Sets`,
      currentValue: currentBig3Sets,
      targetValue: 36,
      unitLabel: 'sets',
      remainingValue: remainingBig3Sets,
      remainingRequirementText:
        remainingBig3Sets > 0
          ? `Complete ${remainingBig3Sets} more working ${remainingBig3Sets === 1 ? 'set' : 'sets'} of Squat, Bench Press, or Deadlift variations.`
          : 'All 36 Big-3 compound sets completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planBig3Exercises.length > 0
          ? planBig3Exercises
          : ['Barbell Back Squat', 'Barbell Flat Bench Press', 'Conventional Barbell Deadlift', 'Romanian Deadlift'],
      participantsCount: 1120,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'POWERBUILDING TRIAL · BARBELL CLUB SERIES',
      heroTagline: 'Respect the iron! Master the Squat, Bench, and Deadlift with 36 heavy sets!',
      energeticPitch:
        'Inspired by classic barbell club showdowns and powerbuilding strength challenges on Hevy and Strong, the Big-3 Compound Specialist challenge brings you back to raw, foundational strength. Log 12 working sets of Squat variations, 12 working sets of Bench Press variations, and 12 working sets of Hinges/Deadlifts this month to build thick, dense power from head to toe!',
      whyJoinBullets: [
        'Builds raw systemic strength across the three king compound movement patterns',
        'Includes variations like Front Squat, Hack Squat, Incline Bench, and Romanian Deadlifts',
        'Sharpens barbell technique, bracing mechanics, and neuromuscular drive',
        'Claim +10 Rank Points when you complete your 36th heavy compound set'
      ],
      officialRules: [
        'Log 36 total heavy working sets across Squat, Bench Press, and Deadlift movement families.',
        'Working sets must be performed at RPE 7.5 or higher (5–10 rep range recommended).',
        'Complete all 36 compound sets within the month to earn +10 Rank Points.'
      ],
      proTips: [
        'Hit 3 working sets of each Big-3 lift once per week (3 sets × 3 lifts × 4 weeks = 36 sets!).',
        'Alternate heavy barbell days with joint-friendly variations like Romanian Deadlifts and Incline DB Press.',
        'Use the built-in Rest Timer (2–3 minutes between heavy compound sets) to maintain peak bar speed.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '9 Compound Sets Logged', rewardText: 'Week 1 platform foundation complete' },
        { tier: 'Silver', thresholdPct: 60, title: '22 Compound Sets Crushed', rewardText: 'Bar path and bracing locked in' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '36-Set Big-3 Master', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_zero_skip_weeks',
      title: '4-Week Unbroken Split Streak',
      subtitle: 'Hit every scheduled training day in your weekly split for 4 consecutive weeks.',
      targetLabel: `${currentStreakWeeks} / 4 Weeks Completed`,
      currentValue: currentStreakWeeks,
      targetValue: 4,
      unitLabel: 'weeks',
      remainingValue: Math.max(0, 4 - currentStreakWeeks),
      remainingRequirementText:
        currentStreakWeeks < 4
          ? `Complete ${remainingWorkoutsForWeek4} more scheduled routine ${remainingWorkoutsForWeek4 === 1 ? 'session' : 'sessions'} in "${planTitle}" to finish Week 4 unbroken.`
          : 'All 4 weeks of your split completed unbroken!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        (activePlan?.routines || []).map(r => r.dayName).slice(0, 4).length > 0
          ? (activePlan?.routines || []).map(r => r.dayName).slice(0, 4)
          : allPlanExNames,
      participantsCount: 2540,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'ELITE DISCIPLINE · UNBROKEN CHAIN EVENT',
      heroTagline: 'Four weeks. Zero missed split days. Prove your iron willpower!',
      energeticPitch:
        'Inspired by Strava’s 4-Week Streak badges and Peloton’s Perfect Month accolades, the 4-Week Unbroken Split Streak is where true athletes separate themselves from the pack. Whether your personalized plan is a 3-day Full Body split or a 5-day PPL routine, hit every single scheduled workout for 4 straight weeks without breaking the chain and claim +10 Rank Points!',
      whyJoinBullets: [
        'Adapts fairly to your personal split (3-day, 4-day, 5-day, or 6-day program)',
        'Streak Freeze shields protect your chain if an unexpected recovery day is needed',
        'Over 2,500 community athletes are fighting to keep their 4-week streak alive',
        'Rewards +10 Rank Points and elite bragging rights on the Iron Streak leaderboard'
      ],
      officialRules: [
        'Complete all scheduled workouts in your active weekly split for 4 consecutive weeks.',
        'Planned rest days do not break your streak—only skipped training days count against you.',
        'Finish Week 4 unbroken to unlock +10 Rank Points and the Challenge Conqueror badge.'
      ],
      proTips: [
        'Keep a Streak Freeze Shield in reserve from the Rewards Vault just in case travel or life happens.',
        'Never miss a Monday—starting Week 1–4 with an early Monday session sets the tone for the entire week.',
        'Share your weekly check-in to the Community Feed so your gym buddies hold you accountable!'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: 'Week 1 Unbroken', rewardText: '7 days of 100% split adherence complete' },
        { tier: 'Silver', thresholdPct: 50, title: 'Week 2 Halfway Lock', rewardText: 'Two full microcycles conquered with zero skips' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '4-Week Iron Will Champion', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_upper_body_pump',
      title: 'Upper Body Armor — 150 Working Sets',
      subtitle: 'Complete 150 total working sets across Chest, Back, Shoulders, and Arms this month.',
      targetLabel: `${currentUpperSets} / 150 Upper Sets`,
      currentValue: currentUpperSets,
      targetValue: 150,
      unitLabel: 'sets',
      remainingValue: remainingUpperSets,
      remainingRequirementText:
        remainingUpperSets > 0
          ? `Complete ${remainingUpperSets} more working ${remainingUpperSets === 1 ? 'set' : 'sets'} targeting Chest, Back, Shoulders, or Arms.`
          : 'All 150 upper-body working sets completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planUpperExercises.length > 0
          ? planUpperExercises
          : ['Barbell Flat Bench Press', 'Wide-Grip Lat Pulldown', 'Dumbbell Lateral Raise', 'Barbell Curl'],
      participantsCount: 860,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'HYPERTROPHY SPECIALIZATION · TORSO BUILDER',
      heroTagline: 'Build a thick, wide V-taper with 150 high-intensity upper body working sets!',
      energeticPitch:
        'Inspired by classic bodybuilding torso specialization blocks on Gymshark Lifting Club and Hevy, Upper Body Armor challenges you to log 150 quality working sets across your pressing, pulling, delt, and arm movements in 30 days. Pack on upper-body density, widen your lats and capped delts, and claim +10 Rank Points when you hit set #150!',
      whyJoinBullets: [
        'Balances horizontal/vertical pressing with heavy rows and vertical pulls',
        'Counts all barbell, dumbbell, cable, and machine upper-body sets',
        'Ideal for Push/Pull/Legs, Arnold Split, or Upper/Lower lifters',
        'Awards +10 Rank Points and Challenge Conqueror recognition at 150 sets'
      ],
      officialRules: [
        'All logged working sets targeting Chest, Back, Shoulders, Biceps, and Triceps count.',
        'Sets must be taken within 1–3 reps of muscular failure (RPE 7–10).',
        'Complete 150 upper-body sets before the monthly timer ends to claim +10 Rank Points.'
      ],
      proTips: [
        'Pair heavy compound presses with high-rep cable rows and face pulls for shoulder health.',
        'Add 3–4 sets of lateral raises twice a week to rapidly accumulate high-value delt volume.',
        'Around 35–40 upper-body sets per week puts you right on pace to finish strong!'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '38 Upper Sets Logged', rewardText: 'Week 1 upper-body pump locked in' },
        { tier: 'Silver', thresholdPct: 60, title: '90 Upper Sets Crushed', rewardText: 'Torso volume compounding fast' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '150-Set Upper Armor Finisher', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_leg_day_warrior',
      title: 'Never Skip Leg Day — 8 Heavy Lower Sessions',
      subtitle: 'Complete 8 dedicated lower-body workouts featuring Squats, Leg Press, or Hinges.',
      targetLabel: `${currentLegSessions} / 8 Leg Sessions`,
      currentValue: currentLegSessions,
      targetValue: 8,
      unitLabel: 'sessions',
      remainingValue: remainingLegSessions,
      remainingRequirementText:
        remainingLegSessions > 0
          ? `Complete ${remainingLegSessions} more lower-body workout ${remainingLegSessions === 1 ? 'session' : 'sessions'} targeting Quads, Hamstrings, Glutes, or Calves.`
          : 'All 8 heavy lower-body sessions completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planLegExercises.length > 0
          ? planLegExercises
          : ['Barbell Back Squat', 'Machine Hack Squat', 'Romanian Deadlift', 'Seated Leg Curl'],
      participantsCount: 790,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'LOWER BODY GRIT · IRON WHEELS CHALLENGE',
      heroTagline: 'Separating contenders from champions—8 brutal leg days in 30 days!',
      energeticPitch:
        'Anyone can train chest and biceps on a Friday night, but real athletes build their foundation from the ground up! Modeled after viral "Never Skip Leg Day" community gauntlets on Strava and Hevy, this challenge demands 8 full lower-body sessions in a single month. Step into the squat rack, embrace the burn across quads, hamstrings, and glutes, and earn your +10 Rank Points!',
      whyJoinBullets: [
        'Locks in 2 dedicated lower-body sessions per week for 4 straight weeks',
        'Drives massive systemic hormone and strength carryover to all lifts',
        'Covers Quads, Hamstrings, Glutes, and Calves across compounds & machines',
        'Unlock +10 Rank Points upon logging your 8th verified leg session'
      ],
      officialRules: [
        'Each qualifying leg workout must include at least 10 working sets for lower-body muscles.',
        'Must include at least one primary knee-flexion or hip-hinge compound lift per session.',
        'Complete all 8 lower-body sessions this month to earn +10 Rank Points.'
      ],
      proTips: [
        'Split your 2 weekly leg days into one Quad-focused day and one Hamstring/Glute-focused day.',
        'Log your walking lunges, hack squats, and seated leg curls right after your main barbell lift.',
        'Prioritize 8+ hours of sleep after heavy lower-body sessions for maximal leg growth.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '2 Leg Days Survived', rewardText: 'First week of lower-body grit complete' },
        { tier: 'Silver', thresholdPct: 60, title: '5 Leg Days Conquered', rewardText: 'Past the halfway mark—wheels are growing' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '8-Session Leg Day Warrior', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_core_conditioning',
      title: 'Iron Core & Conditioning — 12 Finisher Circuits',
      subtitle: 'Tack on 12 core & metabolic conditioning finishers at the end of your lifting sessions.',
      targetLabel: `${currentCoreFinishers} / 12 Finishers`,
      currentValue: currentCoreFinishers,
      targetValue: 12,
      unitLabel: 'finishers',
      remainingValue: remainingCoreFinishers,
      remainingRequirementText:
        remainingCoreFinishers > 0
          ? `Complete ${remainingCoreFinishers} more workout ${remainingCoreFinishers === 1 ? 'session' : 'sessions'} with Abs & Core or Conditioning exercises.`
          : 'All 12 core & conditioning finisher sessions completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planCoreExercises.length > 0
          ? planCoreExercises
          : ['Hanging Leg Raise', 'Cable Kneeling Crunch', 'Ab Wheel Rollout', 'Plank Hold'],
      participantsCount: 640,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'ATHLETIC ENGINE · PELOTON & FUNCTIONAL STYLE',
      heroTagline: 'Bulletproof your midsection and gas tank with 12 post-workout finishers!',
      energeticPitch:
        'Inspired by Peloton Strength+ core blocks and functional conditioning challenges, the Iron Core & Conditioning challenge turns the final 10 minutes of your workout into a furnace! Add a 3-times-a-week ab and conditioning finisher—hanging leg raises, cable crunches, planks, or sled pushes—to forge rock-solid trunk stability that boosts your Squat and Deadlift while earning +10 Rank Points!',
      whyJoinBullets: [
        'Strengthens intra-abdominal bracing for heavier, safer compound lifts',
        'Takes just 8–10 focused minutes at the end of 3 workouts per week',
        'Improves work capacity and inter-set recovery speed',
        'Claim +10 Rank Points when you complete your 12th finisher session'
      ],
      officialRules: [
        'Log at least 3 working sets of direct Core/Abdominal or Conditioning work in a workout.',
        'Up to 3 qualifying finisher sessions per week count toward the 12-session goal.',
        'Complete all 12 finishers within the month to unlock +10 Rank Points.'
      ],
      proTips: [
        'Treat abs like any other muscle group: use progressive overload on Cable Crunches and Hanging Leg Raises.',
        'Superset an upper-ab movement with a lower-ab movement to finish in under 8 minutes.',
        'Exhale fully at peak contraction on every rep for maximum rectus abdominis recruitment.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '3 Finishers Logged', rewardText: 'Week 1 core stability ignited' },
        { tier: 'Silver', thresholdPct: 60, title: '7 Finishers Crushed', rewardText: 'Midsection bracing noticeably stronger' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '12-Finisher Iron Core Master', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_calisthenics_mastery',
      title: 'Calisthenics & Bodyweight Control — 300 Pull-Ups & Dips',
      subtitle: 'Accumulate 300 total reps of Pull-Ups, Chin-Ups, and Parallel Bar Dips this month.',
      targetLabel: `${currentCalisthenicsReps} / 300 Bodyweight Reps`,
      currentValue: currentCalisthenicsReps,
      targetValue: 300,
      unitLabel: 'reps',
      remainingValue: remainingCalisthenicsReps,
      remainingRequirementText:
        remainingCalisthenicsReps > 0
          ? `Log ${remainingCalisthenicsReps} more reps of Pull-Ups, Chin-Ups, Dips, or Bodyweight exercises.`
          : 'All 300 calisthenics bodyweight reps completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planCalisthenicsExercises.length > 0
          ? planCalisthenicsExercises
          : ['Wide-Grip Pull-Up', 'Chin-Up', 'Parallel Bar Triceps Dip', 'Push-Up'],
      participantsCount: 580,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'RELATIVE STRENGTH · NIKE TRAINING CLUB & CALISTHENICS STYLE',
      heroTagline: 'Master your own bodyweight with 300 strict Pull-Ups, Chin-Ups, and Dips!',
      energeticPitch:
        'Inspired by Nike Training Club (NTC) bodyweight mastery collections and global street-workout calisthenics showdowns, this challenge tests your true pound-for-pound relative strength! Whether you perform weighted pull-ups, strict bodyweight chin-ups, or deep chest dips on parallel bars, stack up 300 total reps in 30 days and claim +10 Rank Points!',
      whyJoinBullets: [
        'Builds elite pound-for-pound upper-body pulling and pushing mastery',
        'Counts strict bodyweight, weighted, and band-assisted Pull-Ups, Chin-Ups, and Dips',
        'Decompresses the spine while sculpting wide lats and horseshoe triceps',
        'Awards +10 Rank Points upon hitting your 300th cumulative rep'
      ],
      officialRules: [
        'All logged reps of Pull-Ups, Chin-Ups, Neutral-Grip Pull-Ups, and Parallel Bar Dips count.',
        'Full range of motion required: dead hang to chin-over-bar on pulls, 90° elbow flexion on dips.',
        'Reach 300 cumulative reps within the monthly window to claim +10 Rank Points.'
      ],
      proTips: [
        'Do "Grease the Groove" sets of 5–8 strict pull-ups between warm-up sets on every upper-body day.',
        'Superset Pull-Ups and Parallel Bar Dips at the end of your workout for a massive upper-body pump.',
        'Just 15 total reps across 20 workouts (or 25 reps across 12 workouts) gets you to 300!'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '75 Bodyweight Reps', rewardText: 'Grip strength and scapular control locked in' },
        { tier: 'Silver', thresholdPct: 60, title: '180 Rep Bar Specialist', rewardText: 'Relative strength climbing rapidly' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '300-Rep Calisthenics Master', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_early_bird_grind',
      title: '5 AM Dawn Patrol — 10 Morning Sessions',
      subtitle: 'Complete 10 focused gym workouts before 9:00 AM to win the morning.',
      targetLabel: `${currentMorningSessions} / 10 Morning Workouts`,
      currentValue: currentMorningSessions,
      targetValue: 10,
      unitLabel: 'sessions',
      remainingValue: remainingMorningSessions,
      remainingRequirementText:
        remainingMorningSessions > 0
          ? `Complete ${remainingMorningSessions} more qualifying workout ${remainingMorningSessions === 1 ? 'session' : 'sessions'} (8+ sets or 25+ mins) in your program.`
          : 'All 10 Dawn Patrol sessions completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        allPlanExNames.length > 0
          ? allPlanExNames
          : ['Barbell Flat Bench Press', 'Barbell Back Squat', 'Barbell Bent-Over Row'],
      participantsCount: 520,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'MORNING DISCIPLINE · GARMIN & PELOTON DAWN PATROL',
      heroTagline: 'Beat the sunrise! Crush 10 early-morning lifting sessions before the world wakes up!',
      energeticPitch:
        'Modeled after Garmin Connect’s coveted "Early Riser" badges and Peloton’s legendary Dawn Patrol crew, the 5 AM Dawn Patrol challenge is for lifters who get their iron work done before most people hit snooze! Eliminate evening schedule excuses, flood your brain with morning endorphins, log 10 morning sessions this month, and earn +10 Rank Points!',
      whyJoinBullets: [
        'Zero evening distractions or crowded squat racks during early morning hours',
        'Spikes morning dopamine, mental clarity, and metabolic rate for the entire day',
        'Requires just 2–3 morning workouts per week across the month',
        'Unlocks +10 Rank Points and Dawn Patrol finisher status at 10 sessions'
      ],
      officialRules: [
        'Qualifying workouts must be started and logged before 9:00 AM local time.',
        'Minimum session duration of 25 minutes or 8+ completed working sets.',
        'Complete 10 morning sessions within the month to claim +10 Rank Points.'
      ],
      proTips: [
        'Lay out your training clothes, lifting belt, and shaker bottle the night before.',
        'Drink 500ml of water with electrolytes immediately upon waking before touching the barbell.',
        'Add 2 extra minutes of dynamic warm-up sets to lubricate joints for early-morning heavy lifts.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 30, title: '3 Sunrise Sessions', rewardText: 'Early-bird circadian rhythm activated' },
        { tier: 'Silver', thresholdPct: 60, title: '6 Dawn Patrol Check-Ins', rewardText: 'Morning training is now second nature' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '10x Dawn Patrol Commander', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_posterior_chain',
      title: 'Posterior Chain Powerhouse — 80 Back & Hamstring Sets',
      subtitle: 'Complete 80 working sets targeting Back, Traps, Glutes, and Hamstrings this month.',
      targetLabel: `${currentPosteriorSets} / 80 Posterior Sets`,
      currentValue: currentPosteriorSets,
      targetValue: 80,
      unitLabel: 'sets',
      remainingValue: remainingPosteriorSets,
      remainingRequirementText:
        remainingPosteriorSets > 0
          ? `Complete ${remainingPosteriorSets} more working ${remainingPosteriorSets === 1 ? 'set' : 'sets'} targeting Back, Hamstrings, or Glutes.`
          : 'All 80 posterior-chain working sets completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planPosteriorExercises.length > 0
          ? planPosteriorExercises
          : ['Barbell Bent-Over Row', 'Wide-Grip Lat Pulldown', 'Conventional Barbell Deadlift', 'Romanian Deadlift'],
      participantsCount: 490,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'STRUCTURAL BALANCE · HEVY & STRONG PULL SERIES',
      heroTagline: 'Build a thick back, powerful glutes, and steel hamstrings with 80 posterior sets!',
      energeticPitch:
        'Most lifters over-train the "mirror muscles" in front and neglect the engine in the back! Inspired by structural-balance challenges on Hevy and Strong, Posterior Chain Powerhouse dares you to log 80 high-effort working sets across Barbell Rows, Lat Pulldowns, Romanian Deadlifts, Hip Thrusts, and Leg Curls. Bulletproof your spine and posture while earning +10 Rank Points!',
      whyJoinBullets: [
        'Corrects rounded shoulders and anterior dominance from desk work and heavy pressing',
        'Builds 3D back thickness, lower-back resilience, and explosive hip extension',
        'Includes all Back, Rear Delt, Glute, and Hamstring compound and machine sets',
        'Awards +10 Rank Points when you complete your 80th posterior-chain working set'
      ],
      officialRules: [
        'All working sets targeting Back, Lats, Traps, Rear Delts, Glutes, and Hamstrings qualify.',
        'Maintain strict torso control without excessive momentum on rows and hinges.',
        'Complete 80 posterior-chain sets this month to unlock +10 Rank Points.'
      ],
      proTips: [
        'Aim for a 1.5-to-1 pulling-to-pressing ratio in your weekly upper-body programming.',
        'Pause for 1 full second at peak contraction on seated cable rows, face pulls, and leg curls.',
        '20 posterior sets per week (e.g., 12 Back sets + 8 Hamstring/Glute sets) hits 80 right on schedule!'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '20 Posterior Sets', rewardText: 'Pulling and hinge mechanics locked in' },
        { tier: 'Silver', thresholdPct: 60, title: '48 Posterior Sets', rewardText: 'Noticeably thicker upper back and stronger hinges' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '80-Set Posterior Powerhouse', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_time_under_tension',
      title: '1,000 Active Training Minutes Club',
      subtitle: 'Accumulate 1,000 total minutes of logged gym training time across the month.',
      targetLabel: `${currentActiveMinutes.toLocaleString()} / 1,000 Minutes`,
      currentValue: currentActiveMinutes,
      targetValue: 1000,
      unitLabel: 'mins',
      remainingValue: remainingActiveMinutes,
      remainingRequirementText:
        remainingActiveMinutes > 0
          ? `Log ${remainingActiveMinutes.toLocaleString()} more active training minutes in the Workout Logger.`
          : 'All 1,000 active training minutes completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        allPlanExNames.length > 0
          ? allPlanExNames
          : ['Barbell Flat Bench Press', 'Barbell Back Squat', 'Wide-Grip Lat Pulldown'],
      participantsCount: 450,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'ENDURANCE & GRIT · PELOTON ACTIVE MINUTES STYLE',
      heroTagline: 'Clock in 1,000 focused minutes under the iron this month!',
      energeticPitch:
        'Directly inspired by Peloton’s flagship Active Minutes challenges and Garmin’s Monthly Intensity Minutes badges, the 1,000 Active Training Minutes Club rewards total time invested in your craft! Every minute you spend warming up, lifting heavy, resting with intent, and stretching in the Workout Logger adds to your monthly clock. Cross the 1,000-minute mark and claim +10 Rank Points!',
      whyJoinBullets: [
        'Rewards complete, unhurried workouts including proper warm-ups and accessory work',
        'Works seamlessly across strength, hypertrophy, and conditioning sessions',
        'Just ~250 minutes per week (e.g., five 50-minute sessions) completes the challenge',
        'Earn +10 Rank Points and the 1,000-Minute Club finisher accolade'
      ],
      officialRules: [
        'All active workout durations logged in the app count toward your 1,000-minute goal.',
        'Individual sessions are capped at 120 credited minutes to prevent idle timer inflation.',
        'Reach 1,000 total minutes before month-end to earn +10 Rank Points.'
      ],
      proTips: [
        'Five 50-minute workouts per week (or four 65-minute workouts) puts you over 1,000 minutes easily.',
        'Include a 5-minute dynamic warm-up and a 5-minute post-lift mobility cooldown on every session.',
        'Keep rest periods structured with the Rest Timer so every minute in the gym is productive.'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '250 Minutes Logged', rewardText: 'Over 4 hours of focused iron work complete' },
        { tier: 'Silver', thresholdPct: 60, title: '600 Minutes Crushed', rewardText: '10 full hours of training in the bank' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '1,000-Minute Iron Clock Finisher', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_unilateral_symmetry',
      title: 'Unilateral Symmetry & Stabilizer — 60 Single-Limb Sets',
      subtitle: 'Log 60 working sets of single-arm or single-leg exercises to erase imbalances.',
      targetLabel: `${currentUnilateralSets} / 60 Unilateral Sets`,
      currentValue: currentUnilateralSets,
      targetValue: 60,
      unitLabel: 'sets',
      remainingValue: remainingUnilateralSets,
      remainingRequirementText:
        remainingUnilateralSets > 0
          ? `Complete ${remainingUnilateralSets} more working ${remainingUnilateralSets === 1 ? 'set' : 'sets'} of Dumbbell, Kettlebell, or single-limb exercises.`
          : 'All 60 unilateral working sets completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        planUnilateralExercises.length > 0
          ? planUnilateralExercises
          : ['Incline Dumbbell Press', 'Dumbbell Lateral Raise', 'Bulgarian Split Squat', 'Single-Arm Dumbbell Row'],
      participantsCount: 410,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'SYMMETRY & PREHAB · ATHLETIC PERFORMANCE SERIES',
      heroTagline: 'Fix left-to-right imbalances with 60 brutal unilateral working sets!',
      energeticPitch:
        'Inspired by pro athletic prehab protocols on Nike Training Club and bodybuilding symmetry blocks, this challenge shines a spotlight on single-limb mastery! Bulgarian Split Squats, Single-Arm Dumbbell Rows, Walking Lunges, Single-Arm Cable Lateral Raises, and Concentration Curls expose weak links, fire up hip and shoulder stabilizers, and earn you +10 Rank Points!',
      whyJoinBullets: [
        'Eliminates left-vs-right strength asymmetries that stall barbell PRs',
        'Recruits deep hip, core, and rotator-cuff stabilizer muscles',
        'Includes all dumbbell, cable, and machine single-arm or single-leg exercises',
        'Claim +10 Rank Points upon completing your 60th unilateral set'
      ],
      officialRules: [
        'Qualifying sets must be unilateral (each limb works independently via dumbbells, cables, or split stances).',
        'Always start each set with your weaker side and match the exact reps on your stronger side.',
        'Complete 60 unilateral sets this month to earn +10 Rank Points.'
      ],
      proTips: [
        'Swap one bilateral accessory movement per workout for a unilateral variation (e.g., Bulgarian Split Squats).',
        'Use straps on heavy Single-Arm Dumbbell Rows so grip never limits your lat contraction.',
        'Logging just 3–4 unilateral sets across 16 workouts gets you to 60 sets!'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '15 Unilateral Sets', rewardText: 'Left-to-right stabilizer activation underway' },
        { tier: 'Silver', thresholdPct: 60, title: '36 Unilateral Sets', rewardText: 'Noticeable balance and bilateral carryover' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '60-Set Symmetry Specialist', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    },
    {
      id: 'chal_mobility_recovery',
      title: 'Active Recovery & Mobility Flow — 12 Post-Lift Sessions',
      subtitle: 'Complete 12 dedicated warm-up mobility or post-workout decompression flows.',
      targetLabel: `${currentMobilityFlows} / 12 Mobility Flows`,
      currentValue: currentMobilityFlows,
      targetValue: 12,
      unitLabel: 'flows',
      remainingValue: remainingMobilityFlows,
      remainingRequirementText:
        remainingMobilityFlows > 0
          ? `Complete ${remainingMobilityFlows} more workout or warm-up/mobility ${remainingMobilityFlows === 1 ? 'session' : 'sessions'} in the Workout Logger.`
          : 'All 12 mobility & recovery flows completed!',
      linkedProgramTitle: planTitle,
      linkedProgramExercises:
        allPlanExNames.length > 0
          ? allPlanExNames
          : ['Warm-Up & Mobility Flow', 'Thoracic Spine Opener', '90/90 Hip Stretch'],
      participantsCount: 375,
      daysLeft: 12,
      rewardPts: 10,
      categoryBadge: 'LONGEVITY & RECOVERY · GARMIN & NTC MOBILITY',
      heroTagline: 'Train hard, recover smarter! Log 12 mobility & joint-longevity flows!',
      energeticPitch:
        'Inspired by Garmin Connect’s Body Battery recovery challenges and Peloton & Nike Training Club restorative mobility series, this challenge proves that recovery is where growth actually happens! Dedicate 10 minutes three times a week to thoracic spine openers, hip 90/90 stretches, ankle dorsiflexion work, and shoulder dislocations to unlock deeper squat depth and pain-free pressing—plus +10 Rank Points!',
      whyJoinBullets: [
        'Unlocks deeper squat depth, smoother overhead mobility, and healthier joints',
        'Reduces Delayed Onset Muscle Soreness (DOMS) between heavy training days',
        'Takes just 3 mobility check-ins per week alongside your regular split',
        'Awards +10 Rank Points when you complete your 12th recovery flow'
      ],
      officialRules: [
        'Complete at least 8–10 minutes of targeted mobility, foam rolling, or static decompression stretching.',
        'Can be logged as a post-workout cooldown or a standalone active recovery day session.',
        'Finish all 12 flows within the month to claim +10 Rank Points.'
      ],
      proTips: [
        'Pair thoracic extensions and band pull-aparts before Bench/Overhead days, and 90/90 hip openers before Squat days.',
        'Hold post-workout static stretches for 45–60 seconds with slow nasal breathing to shift into parasympathetic recovery.',
        'Dead hangs from a pull-up bar for 60 seconds after deadlifts feel amazing for spinal decompression!'
      ],
      milestones: [
        { tier: 'Bronze', thresholdPct: 25, title: '3 Mobility Flows', rewardText: 'Joint range of motion opening up' },
        { tier: 'Silver', thresholdPct: 60, title: '7 Mobility Flows', rewardText: 'Faster recovery between heavy compound days' },
        { tier: 'Gold Finisher', thresholdPct: 100, title: '12-Flow Longevity Athlete', rewardText: '+10 Rank Points & Challenge Conqueror Badge' }
      ]
    }
  ];
}

export interface AutoCompletedChallengesResult {
  newlyCompletedChallenges: CommunityChallengeItem[];
  updatedCompletedIds: string[];
  updatedRewardsProfile?: RewardsProfile;
}

/**
 * Evaluates all joined challenges against the user's completed programs and exercises.
 * Any joined challenge whose physical target is reached (currentValue >= targetValue)
 * is marked as complete automatically without requiring the user to press Complete.
 */
export function evaluateAutoCompletedChallenges(
  history: ActiveWorkout[],
  activePlan: WorkoutPlan | null | undefined,
  personalRecords: PersonalRecord[],
  unit: 'kg' | 'lbs'
): AutoCompletedChallengesResult {
  const joinedIds = getJoinedChallengeIds();
  const completedIds = getCompletedChallengeIds();
  const reminderIds = getChallengeReminderIds();

  const challenges = computeLiveMonthlyChallenges(history, activePlan, personalRecords, unit);
  const newlyCompletedChallenges: CommunityChallengeItem[] = [];
  const nextCompletedIds = [...completedIds];
  let nextReminderIds = [...reminderIds];
  let latestRewardsProfile: RewardsProfile | undefined;

  for (const chal of challenges) {
    const isJoined = joinedIds.includes(chal.id);
    const isAlreadyCompleted = nextCompletedIds.includes(chal.id);

    if (isJoined && !isAlreadyCompleted && chal.currentValue >= chal.targetValue) {
      nextCompletedIds.push(chal.id);
      newlyCompletedChallenges.push(chal);
      nextReminderIds = nextReminderIds.filter(id => id !== chal.id);
      const rewardRes = awardChallengeCompleted(chal.id, chal.title);
      latestRewardsProfile = rewardRes.profile;
    }
  }

  if (newlyCompletedChallenges.length > 0) {
    saveCompletedChallengeIds(nextCompletedIds);
    saveChallengeReminderIds(nextReminderIds);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gympax:challenges-auto-completed', {
          detail: {
            completedIds: nextCompletedIds,
            newlyCompleted: newlyCompletedChallenges
          }
        })
      );
    }
  }

  return {
    newlyCompletedChallenges,
    updatedCompletedIds: nextCompletedIds,
    updatedRewardsProfile: latestRewardsProfile
  };
}
