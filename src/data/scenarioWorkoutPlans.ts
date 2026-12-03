import { WorkoutPlan, EquipmentPlanCategory, MuscleGroup, ExperienceLevel, FitnessGoal, ExerciseDefinition } from '../types';
import { EQUIPMENT_PLAN_CATEGORIES, EQUIPMENT_CATEGORY_PLANS } from './equipmentCategoryPlans';
import { MUSCLE_SHAPE_GROUPS, MUSCLE_SHAPE_PLANS } from './muscleShapePlans';
import { BASE_EXERCISE_DATABASE } from './exercises';
import { getUniquePlanThumbnailUrl } from './planThumbnails';

type PlanCategorySlug = 'full_body' | 'weight_loss' | 'strength_power' | 'easy_foundations';

interface ScenarioArchetype {
  category: PlanCategorySlug;
  isPro: boolean;
  level: ExperienceLevel;
  goal: FitnessGoal;
  daysPerWeek: number;
  titleTemplate: (equipLabel: string, muscleLabel: string) => string;
  subtitleTemplate: (equipLabel: string, muscleLabel: string) => string;
  descriptionTemplate: (equipLabel: string, muscleLabel: string) => string;
  howToUse: string;
}

const SCENARIO_ARCHETYPES: ScenarioArchetype[] = [
  // ==========================================
  // 1. STRENGTH & POWER (4 Free + 4 Pro)
  // ==========================================
  {
    category: 'strength_power',
    isPro: false,
    level: 'Intermediate',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} 5×5 Strength & Mass Protocol`,
    subtitleTemplate: (eq, m) => `Reg Park & StrongLifts-inspired 5×5 ${eq.toLowerCase()} compound overload for ${m.toLowerCase()} density`,
    descriptionTemplate: (eq, m) =>
      `Inspired by classic 5×5 linear progression systems. Concentrates heavy mechanical tension on the ${m.toLowerCase()} using ${eq.toLowerCase()} movements to build raw strength and thick myofibrillar size.`,
    howToUse:
      'Train 3 non-consecutive days per week (Mon/Wed/Fri). Rest 2–3 minutes on primary 5×5 sets and add load whenever all target reps are completed at RPE 8.5.'
  },
  {
    category: 'strength_power',
    isPro: false,
    level: 'Intermediate',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} PHUL Power-Hypertrophy Split`,
    subtitleTemplate: (eq, m) => `Brandon Campbell-inspired 4-day ${eq.toLowerCase()} strength & hypertrophy ${m.toLowerCase()} builder`,
    descriptionTemplate: (eq, m) =>
      `Splits your training week into 2 heavy strength days and 2 high-volume hypertrophy days focused on the ${m.toLowerCase()} using ${eq.toLowerCase()} exercises for maximum progressive overload.`,
    howToUse:
      'Perform Days 1–2 with heavier loads (6–8 reps) and 2-minute rests, then Days 3–4 with moderate loads (10–15 reps) and 60–90s rests for maximum cell swelling.'
  },
  {
    category: 'strength_power',
    isPro: false,
    level: 'Intermediate',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} 3D Lengthened Stretch & Overload`,
    subtitleTemplate: (eq, m) => `Science-based stretched-position ${eq.toLowerCase()} hypertrophy for ${m.toLowerCase()} growth`,
    descriptionTemplate: (eq, m) =>
      `Applies modern sports science research on stretch-mediated hypertrophy. Emphasizes a controlled 3-second eccentric and loaded pause in the lengthened range of every ${eq.toLowerCase()} ${m.toLowerCase()} exercise.`,
    howToUse:
      'Use a 3-1-1-0 tempo on all movements, holding a 1-second pause at maximum stretch before driving forcefully to peak contraction.'
  },
  {
    category: 'strength_power',
    isPro: false,
    level: 'Intermediate',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} Golden Era Volume & Power Builder`,
    subtitleTemplate: (eq, m) => `Classic pyramid loading & high-volume ${eq.toLowerCase()} sculpting for ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `Channels Golden Era bodybuilding principles by pairing ascending/descending pyramid sets with deep pump finishers exclusively using your ${eq.toLowerCase()} setup for standout ${m.toLowerCase()} development.`,
    howToUse:
      'Pyramid up in weight over 4 sets (12, 10, 8, 6 reps) on the primary exercise, then chase a deep muscular pump on the isolation finishers.'
  },
  {
    category: 'strength_power',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} PHAT Power-Hypertrophy Pro Split`,
    subtitleTemplate: (eq, m) => `Layne Norton-inspired 4-day ${eq.toLowerCase()} power & high-velocity ${m.toLowerCase()} hypertrophy`,
    descriptionTemplate: (eq, m) =>
      `Combines 2 heavy power-focused sessions with 2 high-velocity hypertrophy sessions tailored specifically for ${eq.toLowerCase()} ${m.toLowerCase()} specialization, maximizing both fast-twitch recruitment and sarcoplasmic volume.`,
    howToUse:
      'Perform Days 1–2 with heavy loads and explosive concentric intent, followed by 1 rest day, then Days 3–4 with controlled 3-second eccentrics and 60–90s rest.'
  },
  {
    category: 'strength_power',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} 5/3/1 Boring But Big (BBB) Pro`,
    subtitleTemplate: (eq, m) => `Jim Wendler-inspired wave progression + 5×10 ${eq.toLowerCase()} ${m.toLowerCase()} volume`,
    descriptionTemplate: (eq, m) =>
      `Pairs structured top-set strength waves with brutal 5-sets-of-10 volume back-off sets on your primary ${eq.toLowerCase()} ${m.toLowerCase()} lifts to break plateaus and pack on dense muscle tissue.`,
    howToUse:
      'Hit your top strength sets at RPE 8.5–9, then reduce resistance by 25–30% and complete 5 sets of 10 strict repetitions with 90 seconds rest.'
  },
  {
    category: 'strength_power',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} DoggCrapp (DC) Rest-Pause Pro`,
    subtitleTemplate: (eq, m) => `Dante Trudel-inspired high-intensity rest-pause & loaded stretching for ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `An elite high-intensity pro protocol using extended rest-pause sets (taking one working set through 3 mini-failures separated by 15 deep breaths) and loaded fascia stretching for rapid ${m.toLowerCase()} growth.`,
    howToUse:
      'Warm up thoroughly, then take the final working set of each exercise to technical failure, rest 20 seconds, hit failure again, rest 20 seconds, and finish.'
  },
  {
    category: 'strength_power',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} German Volume 10×10 (GVT) Pro`,
    subtitleTemplate: (eq, m) => `Charles Poliquin's legendary 10-sets-of-10 ${eq.toLowerCase()} hypertrophy shock system`,
    descriptionTemplate: (eq, m) =>
      `Subjects target ${m.toLowerCase()} motor units to unprecedented volume via 10 sets of 10 repetitions on primary ${eq.toLowerCase()} movements, forcing rapid hypertrophy in lagging muscle fibers.`,
    howToUse:
      'Select a load you could normally lift for 15–20 reps and perform 10 sets of 10 reps with strictly timed 60–90 second rest intervals.'
  },

  // ==========================================
  // 2. FULL BODY PLANS (4 Free + 4 Pro)
  // ==========================================
  {
    category: 'full_body',
    isPro: false,
    level: 'Intermediate',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} Full-Body ${m} Priority DUP Split`,
    subtitleTemplate: (eq, m) => `3-day Daily Undulating Periodization placing ${m.toLowerCase()} first in every session`,
    descriptionTemplate: (eq, m) =>
      `Based on Daily Undulating Periodization (DUP) research. Trains the ${m.toLowerCase()} at the start of all 3 weekly ${eq.toLowerCase()} sessions while your central nervous system is fresh.`,
    howToUse:
      'Run 3 days per week (Mon/Wed/Fri), rotating Heavy (6–8 reps), Moderate (10–12 reps), and Metabolic (15 reps) rep ranges across the week.'
  },
  {
    category: 'full_body',
    isPro: false,
    level: 'Intermediate',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} 3-Day Heavy / Light / Medium ${m} Focus`,
    subtitleTemplate: (eq, m) => `Bill Starr's classic HLM 3-day system adapted for ${eq.toLowerCase()} ${m.toLowerCase()} priority`,
    descriptionTemplate: (eq, m) =>
      `Uses Bill Starr's proven Heavy, Light, and Medium systemic wave across 3 weekly sessions so your ${m.toLowerCase()} receives high-frequency stimulation with optimal recovery between workouts.`,
    howToUse:
      'Day 1 is your Heavy threshold session (RPE 9), Day 2 is Light technique & speed work (RPE 7.5), and Day 3 is Medium volume hypertrophy (RPE 8.5).'
  },
  {
    category: 'full_body',
    isPro: false,
    level: 'Intermediate',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} Silver Era 3-Day ${m} & Physique Blueprint`,
    subtitleTemplate: (eq, m) => `Steve Reeves & Reg Park-inspired 3-day ${eq.toLowerCase()} symmetry & ${m.toLowerCase()} mass plan`,
    descriptionTemplate: (eq, m) =>
      `Modeled after the classic 3-day routines of the Silver Era. Emphasizes aesthetic proportions and high-frequency ${m.toLowerCase()} work using your ${eq.toLowerCase()} setup.`,
    howToUse:
      'Train Monday, Wednesday, and Friday with full days of rest in between. Focus on full range of motion and deep breathing between sets.'
  },
  {
    category: 'full_body',
    isPro: false,
    level: 'Intermediate',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} 4-Day High-Frequency ${m} Builder`,
    subtitleTemplate: (eq, m) => `Menno Henselmans-inspired 4-day high-frequency ${eq.toLowerCase()} protein synthesis split`,
    descriptionTemplate: (eq, m) =>
      `Spreads ${m.toLowerCase()} training volume across 4 balanced ${eq.toLowerCase()} sessions per week so every set is performed with maximum quality and minimal junk volume.`,
    howToUse:
      'Perform 4 sessions per week (Mon/Tue/Thu/Fri). Stop each set 1 rep shy of technical failure (RPE 8.5–9) to maintain high recovery.'
  },
  {
    category: 'full_body',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 5,
    titleTemplate: (eq, m) => `${eq} 5-Day High-Frequency ${m} Specialization Pro`,
    subtitleTemplate: (eq, m) => `Elite 5-day ${eq.toLowerCase()} micro-dosing protocol for rapid ${m.toLowerCase()} transformation`,
    descriptionTemplate: (eq, m) =>
      `An advanced pro-level high-frequency specialization block that distributes ${m.toLowerCase()} volume across 5 structured ${eq.toLowerCase()} sessions per week to elevate protein synthesis without joint burnout.`,
    howToUse:
      'Train 5 days per week keeping sets 1–2 reps shy of failure (RPE 8–8.5) on Days 1–4, then push the final Friday specialization finisher to RPE 9.5.'
  },
  {
    category: 'full_body',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} GZCLP Tiered ${m} Linear Progression Pro`,
    subtitleTemplate: (eq, m) => `Cody Lefever-inspired Tier 1 strength, Tier 2 volume & Tier 3 ${m.toLowerCase()} pump pyramid`,
    descriptionTemplate: (eq, m) =>
      `Organizes every ${eq.toLowerCase()} session into a 3-tier pyramid: Tier 1 heavy neural strength, Tier 2 moderate compound volume, and Tier 3 high-rep ${m.toLowerCase()} metabolic finishers.`,
    howToUse:
      'Focus maximum effort on the Tier 1 lead exercise, then transition smoothly into Tier 2 and Tier 3 hypertrophy sets with 60–90s rest.'
  },
  {
    category: 'full_body',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} Norwegian High-Frequency ${m} Overload Pro`,
    subtitleTemplate: (eq, m) => `Sports-science high-frequency ${eq.toLowerCase()} volume accumulation for ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `Inspired by the famous Norwegian Frequency Project. Uses frequent, sub-maximal ${eq.toLowerCase()} stimulation of the ${m.toLowerCase()} to drive superior hypertrophy and strength adaptations.`,
    howToUse:
      'Maintain strict form and consistent bar/movement speed across all 4 weekly exposures, increasing total weekly volume by 1 set every 2 weeks.'
  },
  {
    category: 'full_body',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} Super-Volume 20-Rep ${m} Mass Protocol Pro`,
    subtitleTemplate: (eq, m) => `Old-school 20-rep breathing set ${eq.toLowerCase()} mass protocol for ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `Adapts the legendary 20-rep breathing protocol to your ${eq.toLowerCase()} ${m.toLowerCase()} training, combining a grueling 20-rep top set with targeted accessory work for rapid muscular expansion.`,
    howToUse:
      'Take your 10-rep max on the lead movement and perform 20 reps by taking 2–3 deep breaths between reps from rep 10 to 20.'
  },

  // ==========================================
  // 3. WEIGHT LOSS & SHRED (4 Free + 4 Pro)
  // ==========================================
  {
    category: 'weight_loss',
    isPro: false,
    level: 'Intermediate',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} German Body Comp (GBC) Shred`,
    subtitleTemplate: (eq, m) => `Charles Poliquin's lactic-acid ${eq.toLowerCase()} fat incinerator for ${m.toLowerCase()} definition`,
    descriptionTemplate: (eq, m) =>
      `Adapted from Charles Poliquin's German Body Composition protocol. Uses short 45-second rest periods and high-time-under-tension ${eq.toLowerCase()} sequences to carve deep ${m.toLowerCase()} definition while incinerating calories.`,
    howToUse:
      'Perform exercises with strict 3-0-1-0 tempo and keep rest intervals between 45 and 60 seconds to maximize lactic acid and post-workout calorie burn (EPOC).'
  },
  {
    category: 'weight_loss',
    isPro: false,
    level: 'Intermediate',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} HIIT Metabolic Resistance Torcher`,
    subtitleTemplate: (eq, m) => `High-density 3-day ${eq.toLowerCase()} metabolic conditioning & ${m.toLowerCase()} sculpting`,
    descriptionTemplate: (eq, m) =>
      `Blends resistance training with cardiovascular conditioning using continuous ${eq.toLowerCase()} circuits that keep your heart rate in the fat-burning zone while protecting lean ${m.toLowerCase()} mass.`,
    howToUse:
      'Move from one exercise to the next with 30 seconds rest, then rest 90 seconds after completing a full round of all exercises.'
  },
  {
    category: 'weight_loss',
    isPro: false,
    level: 'Intermediate',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} Athletic Recomp & Density Circuit`,
    subtitleTemplate: (eq, m) => `Athlean-style 4-day ${eq.toLowerCase()} body recomposition & ${m.toLowerCase()} definition`,
    descriptionTemplate: (eq, m) =>
      `Engineered for simultaneous fat loss and muscle retention. Uses high-density ${eq.toLowerCase()} supersets to strip stubborn body fat while etching athletic ${m.toLowerCase()} tone.`,
    howToUse:
      'Pair the first two exercises as a superset and the final two exercises as a finisher superset, resting 60 seconds between paired rounds.'
  },
  {
    category: 'weight_loss',
    isPro: false,
    level: 'Intermediate',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} EMOM Calorie Burner & Tone`,
    subtitleTemplate: (eq, m) => `Every-Minute-On-The-Minute ${eq.toLowerCase()} conditioning for ${m.toLowerCase()} endurance`,
    descriptionTemplate: (eq, m) =>
      `Uses structured EMOM (Every Minute on the Minute) pacing with ${eq.toLowerCase()} movements to pack maximum fat-burning work density into 35-minute sessions while sculpting the ${m.toLowerCase()}.`,
    howToUse:
      'Start a running clock and perform your prescribed reps at the top of each minute, using the remainder of the minute as your recovery interval.'
  },
  {
    category: 'weight_loss',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} Vince Gironda 8×8 Density Shred Pro`,
    subtitleTemplate: (eq, m) => `The Iron Guru's 8-sets-of-8 cosmetic conditioning system for ${eq.toLowerCase()} ${m.toLowerCase()} detail`,
    descriptionTemplate: (eq, m) =>
      `An elite contest-prep style density program utilizing 8 sets of 8 reps with ultra-short 30-second rest intervals on ${eq.toLowerCase()} movements to etch razor-sharp ${m.toLowerCase()} separation and vascularity.`,
    howToUse:
      'Select roughly 60–65% of your normal 8-rep weight and perform 8 sets of 8 reps with no more than 30 seconds of rest between sets.'
  },
  {
    category: 'weight_loss',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 5,
    titleTemplate: (eq, m) => `${eq} ${m} 5-Day Contest Prep Striation Protocol Pro`,
    subtitleTemplate: (eq, m) => `Peak-contraction ${eq.toLowerCase()} cutting system for ${m.toLowerCase()} detail & separation`,
    descriptionTemplate: (eq, m) =>
      `Built for lifters in a cutting phase who want stage-ready definition. Combines isometric peak-contraction holds with high-rep ${eq.toLowerCase()} finishers to bring out deep ${m.toLowerCase()} striations.`,
    howToUse:
      'Hold a 2-second hard squeeze at the peak contraction of every rep and keep rest periods strictly at 45 seconds.'
  },
  {
    category: 'weight_loss',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 5,
    titleTemplate: (eq, m) => `${eq} ${m} Hybrid HYROX MetCon Engine Pro`,
    subtitleTemplate: (eq, m) => `5-day hybrid strength-endurance & lactic work capacity for ${eq.toLowerCase()} ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `Inspired by elite hybrid functional fitness competitions. Builds relentless muscular endurance, lactic threshold, and lean ${m.toLowerCase()} conditioning using your ${eq.toLowerCase()} setup.`,
    howToUse:
      'Push through high-rep sets with smooth, rhythmic breathing and minimal transition time between stations.'
  },
  {
    category: 'weight_loss',
    isPro: true,
    level: 'Advanced Pro',
    goal: 'Fat Loss & Shred (Caloric Deficit Conditioning)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} FST-7 Fascia Stretch & Shred Pro`,
    subtitleTemplate: (eq, m) => `Hany Rambod-inspired 7-set finisher ${eq.toLowerCase()} shred system for ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `Concludes each ${eq.toLowerCase()} ${m.toLowerCase()} workout with 7 high-density pump sets separated by 30-second hydration/pose breaks to engorge the muscle belly while burning maximum calories.`,
    howToUse:
      'Perform heavy controlled sets on the first movements, then execute 7 sets of 12 reps with 30s rest on the final exercise.'
  },

  // ==========================================
  // 4. EASY & FOUNDATIONS (4 Free + 4 Pro)
  // ==========================================
  {
    category: 'easy_foundations',
    isPro: false,
    level: 'Beginner',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} Beginner Foundation Blueprint`,
    subtitleTemplate: (eq, m) => `Step-by-step 3-day ${eq.toLowerCase()} starter program for ${m.toLowerCase()} form & tone`,
    descriptionTemplate: (eq, m) =>
      `Designed for beginners and returning lifters. Focuses on joint-friendly ${eq.toLowerCase()} mechanics, mind-muscle connection, and steady weekly progression for the ${m.toLowerCase()}.`,
    howToUse:
      'Train 3 days per week with 1 day of rest between sessions. Focus on smooth, controlled repetitions and clean technique before increasing weight.'
  },
  {
    category: 'easy_foundations',
    isPro: false,
    level: 'Beginner',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} Starting Strength Novice Progression`,
    subtitleTemplate: (eq, m) => `Mark Rippetoe-inspired 3-day novice ${eq.toLowerCase()} progression for ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `Teaches foundational movement mastery and simple linear progression on core ${eq.toLowerCase()} exercises targeting the ${m.toLowerCase()} so beginners gain confidence and rapid early strength.`,
    howToUse:
      'Complete 3 workouts per week. Focus on identical form on every repetition and add a small increment of resistance or 1 extra rep each week.'
  },
  {
    category: 'easy_foundations',
    isPro: false,
    level: 'Beginner',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 2,
    titleTemplate: (eq, m) => `${eq} ${m} 2-Day Minimalist Busy Lifestyle Split`,
    subtitleTemplate: (eq, m) => `Time-efficient 2-day ${eq.toLowerCase()} routine delivering maximum ${m.toLowerCase()} results in 40 mins`,
    descriptionTemplate: (eq, m) =>
      `Built for busy schedules. Concentrates on the highest-return ${eq.toLowerCase()} exercises for the ${m.toLowerCase()} so you can achieve 90% of your muscle-toning goals in just two focused sessions a week.`,
    howToUse:
      'Schedule 2 sessions per week separated by 2–3 days (e.g., Tuesday & Saturday). Make every set count with controlled form.'
  },
  {
    category: 'easy_foundations',
    isPro: false,
    level: 'Beginner',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} Joint-Friendly Mobility & Tone Starter`,
    subtitleTemplate: (eq, m) => `Low-impact 3-day ${eq.toLowerCase()} routine for pain-free ${m.toLowerCase()} strength & posture`,
    descriptionTemplate: (eq, m) =>
      `Prioritizes joint alignment, tendon resilience, and smooth cadence across ${eq.toLowerCase()} exercises to strengthen and sculpt the ${m.toLowerCase()} with zero joint strain.`,
    howToUse:
      'Use light-to-moderate resistance with a smooth 2-second lowering phase and 2-second lifting phase. Never force through joint discomfort.'
  },
  {
    category: 'easy_foundations',
    isPro: true,
    level: 'Beginner',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} Fierce 5 Aesthetic Foundation Pro`,
    subtitleTemplate: (eq, m) => `Guided 3-day ${eq.toLowerCase()} structural balance & ${m.toLowerCase()} aesthetic progression`,
    descriptionTemplate: (eq, m) =>
      `A premium guided foundation system that pairs posture-correcting ${eq.toLowerCase()} movements with targeted ${m.toLowerCase()} hypertrophy so you build an aesthetic, injury-resilient physique from day one.`,
    howToUse:
      'Complete 3 sessions per week. Add 1 rep per set each week until you reach the top of the prescribed rep range, then increase resistance.'
  },
  {
    category: 'easy_foundations',
    isPro: true,
    level: 'Beginner',
    goal: 'Strength & Size (Powerbuilding)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} Tactical Operator Minimalist Strength Pro`,
    subtitleTemplate: (eq, m) => `K. Black-inspired sub-maximal 3-day ${eq.toLowerCase()} wave for ${m.toLowerCase()} strength without soreness`,
    descriptionTemplate: (eq, m) =>
      `Uses sub-maximal percentage waves on core ${eq.toLowerCase()} ${m.toLowerCase()} movements so you build year-round functional strength and muscle tone without crippling soreness or burnout.`,
    howToUse:
      'Train 3 days per week leaving 2–3 reps in reserve on each set, focusing on crisp technique and effortless repeatability.'
  },
  {
    category: 'easy_foundations',
    isPro: true,
    level: 'Beginner',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 3,
    titleTemplate: (eq, m) => `${eq} ${m} Mind-Muscle Tempo & Sculpt Foundation Pro`,
    subtitleTemplate: (eq, m) => `Precision 3-second tempo ${eq.toLowerCase()} neuromuscular activation for ${m.toLowerCase()}`,
    descriptionTemplate: (eq, m) =>
      `Teaches advanced mind-muscle connection and tempo control on ${eq.toLowerCase()} movements so you learn to isolate and contract the ${m.toLowerCase()} fibers with pro-level precision.`,
    howToUse:
      'Lower the weight over 3 full seconds, pause for 1 second, and squeeze the target muscle deliberately on every repetition.'
  },
  {
    category: 'easy_foundations',
    isPro: true,
    level: 'Beginner',
    goal: 'Hypertrophy (Pure Muscle Mass)',
    daysPerWeek: 4,
    titleTemplate: (eq, m) => `${eq} ${m} 4-Week Progressive Beginner Mastery Pro`,
    subtitleTemplate: (eq, m) => `Structured 4-day ${eq.toLowerCase()} step-loading foundation for rapid ${m.toLowerCase()} development`,
    descriptionTemplate: (eq, m) =>
      `Guides you from foundational movement patterns to intermediate hypertrophy volume over a structured 4-day ${eq.toLowerCase()} split tailored to the ${m.toLowerCase()}.`,
    howToUse:
      'Perform 4 short, focused sessions per week. Log every set and aim to beat your previous week by 1 rep or 2.5 lbs.'
  }
];

function exerciseMatchesEquipment(exId: string, exName: string, exEquipment: string, equipId: EquipmentPlanCategory): boolean {
  const hay = `${exId} ${exName}`.toLowerCase();
  if (hay.includes('stretch') || hay.includes('yoga') || hay.includes('circles')) {
    return false;
  }
  const hasCommercialMachineOrCable =
    exEquipment === 'Cable' ||
    exEquipment === 'Machine' ||
    exEquipment === 'Smith Machine' ||
    hay.includes('cable') ||
    hay.includes('machine') ||
    hay.includes('lever') ||
    hay.includes('sled') ||
    hay.includes('smith') ||
    hay.includes('pulley');

  switch (equipId) {
    case 'commercial_gym':
      return true;
    case 'cable_machine':
      return (
        exEquipment === 'Cable' ||
        hay.includes('cable') ||
        hay.includes('pulley') ||
        hay.includes('crossover') ||
        hay.includes('pushdown') ||
        hay.includes('pulldown') ||
        hay.includes('band')
      );
    case 'kettlebell_only':
      return hay.includes('kettlebell');
    case 'bodyweight_only':
      return (
        exEquipment === 'Bodyweight' &&
        !hasCommercialMachineOrCable &&
        !hay.includes('barbell') &&
        !hay.includes('dumbbell') &&
        !hay.includes('kettlebell') &&
        !hay.includes('ez_bar')
      );
    case 'dumbbells_only':
      return (
        exEquipment === 'Dumbbell' &&
        !hasCommercialMachineOrCable &&
        !hay.includes('barbell') &&
        !hay.includes('kettlebell')
      );
    case 'free_weights_only':
      return (
        (exEquipment === 'Barbell' || exEquipment === 'Dumbbell' || hay.includes('kettlebell')) &&
        !hasCommercialMachineOrCable
      );
    case 'home_gym':
      return (
        (exEquipment === 'Barbell' ||
          exEquipment === 'Dumbbell' ||
          exEquipment === 'Bodyweight' ||
          hay.includes('kettlebell')) &&
        !hasCommercialMachineOrCable
      );
    default:
      return true;
  }
}

function getCuratedExercisesForScenario(equipId: EquipmentPlanCategory, muscleId: MuscleGroup): ExerciseDefinition[] {
  if (muscleId === 'Full Body') {
    const majorMuscles: MuscleGroup[] = ['Quads', 'Chest', 'Back', 'Shoulders', 'Hamstrings', 'Glutes', 'Biceps', 'Triceps', 'Abs & Core'];
    const balanced: ExerciseDefinition[] = [];
    const seen = new Set<string>();
    for (const m of majorMuscles) {
      const match = BASE_EXERCISE_DATABASE.find(
        ex =>
          ex.primaryMuscle === m &&
          !ex.id.includes('：') &&
          !ex.id.includes('_(female)') &&
          !ex.id.includes('_(male)') &&
          exerciseMatchesEquipment(ex.id, ex.name, ex.equipment, equipId) &&
          !seen.has(ex.id)
      );
      if (match) {
        seen.add(match.id);
        balanced.push(match);
      }
    }
    if (balanced.length >= 6) {
      return balanced;
    }
  }

  const primaryMatches = BASE_EXERCISE_DATABASE.filter(
    ex =>
      ex.primaryMuscle === muscleId &&
      !ex.id.includes('：') &&
      exerciseMatchesEquipment(ex.id, ex.name, ex.equipment, equipId)
  );

  // Prefer non-gender-suffixed IDs first for cleaner variety
  const sortedPrimary = [...primaryMatches].sort((a, b) => {
    const aGender = a.id.includes('_(female)') || a.id.includes('_(male)') ? 1 : 0;
    const bGender = b.id.includes('_(female)') || b.id.includes('_(male)') ? 1 : 0;
    return aGender - bGender;
  });

  const list: ExerciseDefinition[] = [...sortedPrimary];
  const seenIds = new Set(list.map(e => e.id));

  if (list.length < 6) {
    const secondaryMatches = BASE_EXERCISE_DATABASE.filter(
      ex =>
        (ex.primaryMuscle === muscleId || ex.secondaryMuscles?.includes(muscleId)) &&
        !ex.id.includes('：') &&
        exerciseMatchesEquipment(ex.id, ex.name, ex.equipment, equipId)
    );
    for (const ex of secondaryMatches) {
      if (!seenIds.has(ex.id)) {
        seenIds.add(ex.id);
        list.push(ex);
      }
    }
  }

  if (list.length < 6) {
    const fallbackEquipMatches = BASE_EXERCISE_DATABASE.filter(
      ex => !ex.id.includes('：') && exerciseMatchesEquipment(ex.id, ex.name, ex.equipment, equipId)
    );
    for (const ex of fallbackEquipMatches) {
      if (!seenIds.has(ex.id)) {
        seenIds.add(ex.id);
        list.push(ex);
      }
    }
  }

  return list.length > 0 ? list : BASE_EXERCISE_DATABASE.slice(0, 6);
}

export const SCENARIO_WORKOUT_PLANS: WorkoutPlan[] = (() => {
  const generated: WorkoutPlan[] = [];

  for (const equip of EQUIPMENT_PLAN_CATEGORIES) {
    for (const muscle of MUSCLE_SHAPE_GROUPS) {
      const exPool = getCuratedExercisesForScenario(equip.id, muscle.id);
      const baseMusclePlans = MUSCLE_SHAPE_PLANS.filter(p => p.targetMuscleGroup === muscle.id);
      const baseEquipPlans = EQUIPMENT_CATEGORY_PLANS.filter(p => p.targetEquipmentCategory === equip.id);

      SCENARIO_ARCHETYPES.forEach((arch, archIdx) => {
        const pickEx = (offset: number) => exPool[(archIdx * 2 + offset) % exPool.length];
        const makeItem = (offset: number, defaultSets: number, targetReps: string, targetRpe: number) => {
          const def = pickEx(offset);
          return {
            id: def.id,
            exerciseId: def.id,
            name: def.name,
            primary_muscle: def.primary_muscle || def.rawPrimaryMuscle || def.primaryMuscle,
            cdn_url: def.cdn_url || def.cdnUrl || '',
            defaultSets,
            targetReps,
            targetRpe
          };
        };

        const baseMusclePlan = baseMusclePlans[archIdx % Math.max(1, baseMusclePlans.length)];
        const baseEquipPlan = baseEquipPlans[archIdx % Math.max(1, baseEquipPlans.length)];

        // Build 3 distinct training days grounded to the exact equipment and muscle group
        const routines = [
          {
            dayName: `Day 1: ${equip.label} ${muscle.label} Primary Overload`,
            focus: `${muscle.label} Mechanical Tension & Peak Recruitment (${equip.label})`,
            exercises: [
              makeItem(0, 4, arch.category === 'strength_power' ? '6-8' : '10-12', 8.5),
              makeItem(1, 4, arch.category === 'weight_loss' ? '12-15' : '8-10', 8.5),
              makeItem(2, 3, '10-12', 9),
              makeItem(3, 3, '12-15', 9)
            ]
          },
          {
            dayName: `Day 2: ${equip.label} ${muscle.label} Hypertrophy & Stretch`,
            focus: `${muscle.label} Lengthened Hypertrophy & Volume (${equip.label})`,
            exercises: [
              makeItem(1, 4, '8-10', 8.5),
              makeItem(3, 4, '10-12', 9),
              makeItem(4, 3, '12-15', 9),
              makeItem(0, 3, '12-15', 9)
            ]
          },
          {
            dayName: `Day 3: ${equip.label} ${muscle.label} Density & Sculpt Finisher`,
            focus: `${muscle.label} Metabolic Stress & Peak Contraction (${equip.label})`,
            exercises: [
              makeItem(2, 4, '10-12', 8.5),
              makeItem(4, 3, '12-15', 9),
              makeItem(5, 3, '15', 9),
              makeItem(1, 3, '12-15', 9)
            ]
          }
        ];

        const title =
          archIdx < 2 && baseMusclePlan && equip.id === 'commercial_gym'
            ? `${baseMusclePlan.title} (${equip.label})`
            : archIdx === 2 && baseEquipPlan
            ? `${baseEquipPlan.title} — ${muscle.label} Focus`
            : arch.titleTemplate(equip.label, muscle.label);

        const planId = `scenario_${equip.id}_${muscle.id.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${arch.category}_${arch.isPro ? 'pro' : 'free'}_${archIdx}`;

        const rawPlan: WorkoutPlan = {
          id: planId,
          title,
          subtitle: arch.subtitleTemplate(equip.label, muscle.label),
          level: arch.level,
          daysPerWeek: arch.daysPerWeek,
          goal: arch.goal,
          category: arch.category,
          targetEquipmentCategory: equip.id,
          targetMuscleGroup: muscle.id,
          isPro: arch.isPro,
          price: arch.isPro ? 29.99 : 0,
          badge: `${equip.label.toUpperCase()} • ${muscle.label.toUpperCase()}`,
          howToUse: arch.howToUse,
          description: arch.descriptionTemplate(equip.label, muscle.label),
          routines
        };

        generated.push({
          ...rawPlan,
          thumbnail_url: getUniquePlanThumbnailUrl(rawPlan)
        });
      });
    }
  }

  return generated;
})();
