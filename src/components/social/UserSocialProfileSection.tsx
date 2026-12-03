import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Building2,
  Dumbbell,
  Trophy,
  Flame,
  Calendar,
  Clock,
  Edit3,
  Check,
  X,
  UserCheck,
  Award,
  Target,
  Globe,
  Lock,
  Eye,
  Share2,
  Sparkles
} from 'lucide-react';
import {
  UserProfile,
  RewardsProfile,
  UserSubscription,
  ActiveWorkout,
  WorkoutPlan,
  PersonalRecord,
  ExperienceLevel
} from '../../types';
import { GymAvatar } from '../common/GymAvatar';
import { getUserLifterId } from '../../utils/nearbyAthletesStorage';

export interface UserSocialProfileSectionProps {
  userProfile?: UserProfile | null;
  onSaveProfile: (updated: UserProfile) => void;
  rewardsProfile?: RewardsProfile;
  subscription?: UserSubscription;
  workoutHistory?: ActiveWorkout[];
  activePlan?: WorkoutPlan | null;
  personalRecords?: PersonalRecord[] | Record<string, PersonalRecord>;
  connectedFriendsCount: number;
  photosCount: number;
  unit: 'kg' | 'lbs';
  userArea?: string;
  onUpdateArea?: (area: string) => void;
  onPreviewPublicModal?: () => void;
  onOpenRewardsModal?: () => void;
}

const TRAINING_STYLE_OPTIONS = [
  'Bodybuilding & Hypertrophy',
  'Powerbuilding (Strength + Size)',
  'Powerlifting (Squat / Bench / Deadlift)',
  'Athletic & Functional Conditioning',
  'Calisthenics & Weighted Street Workout',
  'Classic Physique & Aesthetics',
  'General Strength & Longevity'
];

const PREFERRED_TIME_OPTIONS = [
  'Early Bird (5:00 AM – 8:00 AM)',
  'Morning Session (8:00 AM – 11:00 AM)',
  'Midday Iron (11:00 AM – 2:00 PM)',
  'Afternoon Peak (2:00 PM – 5:00 PM)',
  'Evening Crew (5:00 PM – 8:00 PM)',
  'Late Night Owl (8:00 PM+)',
  'Flexible / Varies by Day'
];

const BUDDY_STATUS_OPTIONS = [
  'Open to Gym Buddies & Spotters',
  'Looking for Accountability Partner',
  'Open to Weekend Heavy Sessions',
  'Happy to Spot & Share Tips',
  'Training Solo (Headphones On)'
];

const BIO_PRESETS = [
  'Chasing progressive overload, clean technique, and consistent weekly volume. Always down to spot on heavy compounds.',
  'Powerbuilding focus: building a stronger Big 3 while sculpting balanced physique symmetry year-round.',
  'Early morning lifter focused on high-intensity hypertrophy, strict form, and evidence-based recovery.'
];

export const UserSocialProfileSection: React.FC<UserSocialProfileSectionProps> = ({
  userProfile,
  onSaveProfile,
  rewardsProfile,
  subscription,
  workoutHistory = [],
  activePlan,
  personalRecords = [],
  connectedFriendsCount,
  photosCount,
  unit,
  userArea,
  onUpdateArea,
  onPreviewPublicModal,
  onOpenRewardsModal
}) => {
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [savedBanner, setSavedBanner] = useState<boolean>(false);

  const lifterId = getUserLifterId(userProfile);
  const isPro = subscription?.isPro ?? false;

  // Compute real lifetime workout stats from workoutHistory
  const completedWorkouts = workoutHistory.length;
  const totalVolumeKg = workoutHistory.reduce((acc, w) => acc + (w.totalVolumeKg || 0), 0);
  const formattedTotalVolume =
    unit === 'kg'
      ? `${Math.round(totalVolumeKg).toLocaleString()} kg`
      : `${Math.round(totalVolumeKg * 2.20462).toLocaleString()} lbs`;

  // Derive default PRs if customPrs aren't explicitly set yet
  const defaultPrs: { exercise: string; weight: string }[] = (() => {
    if (userProfile?.customPrs && userProfile.customPrs.length > 0) {
      return userProfile.customPrs;
    }
    const entries: PersonalRecord[] = Array.isArray(personalRecords)
      ? personalRecords
      : Object.values(personalRecords || {});
    if (entries.length >= 3) {
      return entries.slice(0, 4).map(pr => ({
        exercise:
          pr.exerciseName ||
          pr.exerciseId
            .replace(/_/g, ' ')
            .replace(/\b\w/g, c => c.toUpperCase()),
        weight:
          unit === 'kg'
            ? `${Math.round(pr.maxWeightKg)} kg`
            : `${Math.round(pr.maxWeightKg * 2.20462)} lbs`
      }));
    }
    return unit === 'kg'
      ? [
          { exercise: 'Barbell Bench Press', weight: '120 kg' },
          { exercise: 'Barbell Back Squat', weight: '160 kg' },
          { exercise: 'Conventional Deadlift', weight: '200 kg' },
          { exercise: 'Overhead Barbell Press', weight: '75 kg' }
        ]
      : [
          { exercise: 'Barbell Bench Press', weight: '265 lbs' },
          { exercise: 'Barbell Back Squat', weight: '355 lbs' },
          { exercise: 'Conventional Deadlift', weight: '440 lbs' },
          { exercise: 'Overhead Barbell Press', weight: '165 lbs' }
        ];
  })();

  // Resolved display fields
  const displayName = userProfile?.name || 'Alex Hunter';
  const defaultHandle = `@${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
  const displayUsername = userProfile?.username?.trim()
    ? userProfile.username.startsWith('@')
      ? userProfile.username.trim()
      : `@${userProfile.username.trim()}`
    : defaultHandle;

  const displayTagline =
    userProfile?.tagline?.trim() ||
    'Progressive overload · Disciplined execution · Year-round strength & hypertrophy';
  const displayBio =
    userProfile?.bio?.trim() ||
    'Dedicated lifter focused on compound progression, balanced muscular symmetry, and consistent weekly training blocks.';
  const displayCity =
    userProfile?.cityOrTown?.trim() ||
    userProfile?.homeTownAddress?.trim() ||
    userArea ||
    'Austin, TX';
  const displayCountry = userProfile?.country?.trim() || 'United States';
  const displayGym = userProfile?.gymName?.trim() || 'Ironworks Performance Gym';
  const displayTrainingStyle =
    userProfile?.trainingStyle?.trim() || 'Bodybuilding & Hypertrophy';
  const displaySplit =
    userProfile?.workoutSplit?.trim() ||
    activePlan?.title ||
    `${userProfile?.daysPerWeek || 5}-Day Periodized Split`;
  const displayPreferredTime =
    userProfile?.preferredWorkoutTime?.trim() || 'Evening Crew (5:00 PM – 8:00 PM)';
  const displayYearsLifting = userProfile?.yearsLifting ?? 4;
  const displayBuddyStatus =
    userProfile?.trainingBuddyStatus?.trim() || 'Open to Gym Buddies & Spotters';
  const displayFavoriteLifts =
    userProfile?.favoriteLifts?.trim() ||
    'Incline Dumbbell Press · Barbell Back Squat · Weighted Pull-Ups · Romanian Deadlift';
  const displayInstagram = userProfile?.instagramHandle?.trim() || '';
  const displayStravaOrSocial = userProfile?.stravaOrSocialLink?.trim() || '';
  const displayVisibility = userProfile?.profileVisibility || 'public';

  // Form states for the interactive profile editor
  const [nameInput, setNameInput] = useState<string>(displayName);
  const [usernameInput, setUsernameInput] = useState<string>(displayUsername);
  const [taglineInput, setTaglineInput] = useState<string>(displayTagline);
  const [bioInput, setBioInput] = useState<string>(userProfile?.bio || displayBio);
  const [cityInput, setCityInput] = useState<string>(displayCity);
  const [countryInput, setCountryInput] = useState<string>(displayCountry);
  const [gymInput, setGymInput] = useState<string>(displayGym);
  const [trainingStyleInput, setTrainingStyleInput] = useState<string>(displayTrainingStyle);
  const [splitInput, setSplitInput] = useState<string>(displaySplit);
  const [preferredTimeInput, setPreferredTimeInput] = useState<string>(displayPreferredTime);
  const [yearsLiftingInput, setYearsLiftingInput] = useState<string>(String(displayYearsLifting));
  const [daysPerWeekInput, setDaysPerWeekInput] = useState<number>(userProfile?.daysPerWeek || 5);
  const [experienceInput, setExperienceInput] = useState<ExperienceLevel>(
    userProfile?.experienceLevel || 'Intermediate'
  );
  const [focusWeakpointInput, setFocusWeakpointInput] = useState<string>(
    userProfile?.focusWeakpoint || 'Upper Chest & Rear Delts'
  );
  const [buddyStatusInput, setBuddyStatusInput] = useState<string>(displayBuddyStatus);
  const [favoriteLiftsInput, setFavoriteLiftsInput] = useState<string>(displayFavoriteLifts);
  const [instagramInput, setInstagramInput] = useState<string>(displayInstagram);
  const [stravaInput, setStravaInput] = useState<string>(displayStravaOrSocial);
  const [visibilityInput, setVisibilityInput] = useState<'public' | 'connections_only'>(
    displayVisibility
  );
  const [prInputs, setPrInputs] = useState<{ exercise: string; weight: string }[]>(defaultPrs);

  useEffect(() => {
    if (!isEditing) {
      setNameInput(displayName);
      setUsernameInput(displayUsername);
      setTaglineInput(displayTagline);
      setBioInput(userProfile?.bio || displayBio);
      setCityInput(displayCity);
      setCountryInput(displayCountry);
      setGymInput(displayGym);
      setTrainingStyleInput(displayTrainingStyle);
      setSplitInput(displaySplit);
      setPreferredTimeInput(displayPreferredTime);
      setYearsLiftingInput(String(displayYearsLifting));
      setDaysPerWeekInput(userProfile?.daysPerWeek || 5);
      setExperienceInput(userProfile?.experienceLevel || 'Intermediate');
      setFocusWeakpointInput(userProfile?.focusWeakpoint || 'Upper Chest & Rear Delts');
      setBuddyStatusInput(displayBuddyStatus);
      setFavoriteLiftsInput(displayFavoriteLifts);
      setInstagramInput(displayInstagram);
      setStravaInput(displayStravaOrSocial);
      setVisibilityInput(displayVisibility);
      setPrInputs(defaultPrs);
    }
  }, [userProfile, isEditing]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = usernameInput.trim()
      ? usernameInput.trim().startsWith('@')
        ? usernameInput.trim()
        : `@${usernameInput.trim()}`
      : defaultHandle;

    const baseProfile: UserProfile = userProfile || {
      name: 'Alex Hunter',
      age: 26,
      gender: 'man',
      heightCm: 180,
      weightKg: 82,
      experienceLevel: 'Intermediate',
      primaryGoal: 'Hypertrophy (Pure Muscle Mass)',
      daysPerWeek: 5,
      equipmentAccess: 'Full Commercial Gym',
      focusWeakpoint: 'Chest',
      onboardingCompleted: true
    };

    const cleanedPrs = prInputs
      .map(p => ({ exercise: p.exercise.trim(), weight: p.weight.trim() }))
      .filter(p => p.exercise && p.weight);

    const updatedProfile: UserProfile = {
      ...baseProfile,
      name: nameInput.trim() || baseProfile.name,
      username: cleanHandle,
      tagline: taglineInput.trim(),
      bio: bioInput.trim(),
      cityOrTown: cityInput.trim(),
      country: countryInput.trim(),
      homeTownAddress: cityInput.trim()
        ? `${cityInput.trim()}${countryInput.trim() ? `, ${countryInput.trim()}` : ''}`
        : baseProfile.homeTownAddress,
      gymName: gymInput.trim(),
      trainingStyle: trainingStyleInput.trim(),
      workoutSplit: splitInput.trim(),
      preferredWorkoutTime: preferredTimeInput.trim(),
      yearsLifting: Math.max(0, parseInt(yearsLiftingInput, 10) || 0),
      daysPerWeek: daysPerWeekInput,
      experienceLevel: experienceInput,
      focusWeakpoint: focusWeakpointInput.trim() || baseProfile.focusWeakpoint,
      trainingBuddyStatus: buddyStatusInput.trim(),
      favoriteLifts: favoriteLiftsInput.trim(),
      instagramHandle: instagramInput.trim().replace(/^@/, ''),
      stravaOrSocialLink: stravaInput.trim(),
      profileVisibility: visibilityInput,
      customPrs: cleanedPrs.length > 0 ? cleanedPrs : defaultPrs
    };

    onSaveProfile(updatedProfile);
    if (onUpdateArea && cityInput.trim()) {
      onUpdateArea(cityInput.trim());
    }
    setIsEditing(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3500);
  };

  const handleUpdatePrRow = (index: number, field: 'exercise' | 'weight', value: string) => {
    setPrInputs(prev =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  return (
    <div className="space-y-5">
      {/* Main Athlete Social Profile Card */}
      <div className="rounded-3xl bg-zinc-900 border border-[#F6721D]/80 overflow-hidden shadow-lg">
        {/* Top Cover Accent Header */}
        <div className="relative p-5 sm:p-6 bg-gradient-to-br from-amber-500/15 via-zinc-900 to-zinc-950 border-b border-zinc-800/90">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            {/* Avatar & Primary Identity */}
            <div className="flex items-start gap-4 min-w-0">
              <div className="shrink-0">
                <GymAvatar
                  avatarType={userProfile?.avatarType}
                  avatarUrl={userProfile?.avatarUrl}
                  avatarId={userProfile?.avatarId || 'u_me'}
                  name={displayName}
                  size="lg"
                  fallbackInitials={displayName.substring(0, 2)}
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h2 className="text-lg sm:text-xl font-bold text-zinc-100 tracking-tight truncate">
                    {displayName}
                  </h2>
                  <span className="text-xs font-mono text-amber-400 font-semibold">
                    {displayUsername}
                  </span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="text-xs font-mono text-zinc-400">
                    ID #{lifterId}
                  </span>
                </div>

                {/* Unboxed Metadata Row: Rank · Experience · Tier · Visibility */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-300">
                  <span className="font-semibold text-amber-400">
                    {isPro ? 'Pro Athlete' : 'Community Athlete'}
                  </span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span>{userProfile?.experienceLevel || 'Intermediate'}</span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span>
                    {displayYearsLifting} {displayYearsLifting === 1 ? 'yr' : 'yrs'} lifting
                  </span>
                  {rewardsProfile && (
                    <>
                      <span className="text-zinc-600" aria-hidden="true">·</span>
                      <span className="font-mono text-emerald-400 font-semibold">
                        {rewardsProfile.rankTitle}
                      </span>
                    </>
                  )}
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-zinc-400">
                    {displayVisibility === 'public' ? (
                      <>
                        <Globe className="w-3 h-3 text-amber-400" />
                        <span>Public Profile</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3 text-zinc-400" />
                        <span>Connections Only</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Tagline / Training Motto */}
                <p className="text-xs sm:text-sm font-medium text-zinc-200 pt-0.5">
                  {displayTagline}
                </p>

                {/* Location, Home Gym & Training Time Row */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-400 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-zinc-300">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      {displayCity}
                      {displayCountry && !displayCity.toLowerCase().includes(displayCountry.toLowerCase())
                        ? `, ${displayCountry}`
                        : ''}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-zinc-300">
                    <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{displayGym}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-zinc-400">
                    <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    <span>{displayPreferredTime}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons: Edit Profile Details & Preview Public Card */}
            <div className="flex items-center gap-2 shrink-0 self-start">
              {onPreviewPublicModal && (
                <button
                  type="button"
                  onClick={onPreviewPublicModal}
                  className="px-3 py-2 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Preview how other lifters see your profile popup"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span>Public View</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isEditing
                    ? 'bg-zinc-800 text-zinc-200 border border-zinc-700'
                    : 'bg-amber-400 hover:bg-amber-300 text-zinc-950 shadow-sm'
                }`}
              >
                {isEditing ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Close Editor</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Profile Details</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {savedBanner && (
            <div className="mt-4 p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Your athlete social profile details have been saved and updated across the community.</span>
            </div>
          )}
        </div>

        {/* Career & Social Quantitative Stats Bar (Strava / Hevy / Strong style) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800/80 bg-zinc-950/70 border-b border-zinc-800/90">
          <div className="p-3.5 sm:p-4 text-center">
            <span className="text-[11px] text-zinc-400 block">Workouts Logged</span>
            <span className="font-mono text-base sm:text-lg font-bold text-zinc-100 tabular-nums mt-0.5 block">
              {completedWorkouts}
            </span>
          </div>

          <div className="p-3.5 sm:p-4 text-center">
            <span className="text-[11px] text-zinc-400 block">Lifetime Volume</span>
            <span className="font-mono text-base sm:text-lg font-bold text-amber-400 tabular-nums mt-0.5 block">
              {formattedTotalVolume}
            </span>
          </div>

          <div className="p-3.5 sm:p-4 text-center">
            <span className="text-[11px] text-zinc-400 block">Active Streak</span>
            <span className="font-mono text-base sm:text-lg font-bold text-emerald-400 tabular-nums mt-0.5 flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 fill-current shrink-0" />
              <span>{rewardsProfile?.currentStreakDays || 1}d</span>
            </span>
          </div>

          <div className="p-3.5 sm:p-4 text-center">
            <span className="text-[11px] text-zinc-400 block">Gym Buddies</span>
            <span className="font-mono text-base sm:text-lg font-bold text-zinc-100 tabular-nums mt-0.5 block">
              {connectedFriendsCount}
            </span>
          </div>

          <div
            onClick={onOpenRewardsModal}
            className={`col-span-2 sm:col-span-1 p-3.5 sm:p-4 text-center ${
              onOpenRewardsModal ? 'cursor-pointer hover:bg-zinc-900/60 transition-colors' : ''
            }`}
          >
            <span className="text-[11px] text-zinc-400 block">Discipline Points</span>
            <span className="font-mono text-base sm:text-lg font-bold text-amber-400 tabular-nums mt-0.5 block">
              {(rewardsProfile?.points || 0).toLocaleString()} pts
            </span>
          </div>
        </div>

        {/* Profile Details Body (2-Column Responsive Layout) */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (7 cols): About / Bio, Training Profile & Social Links */}
          <div className="lg:col-span-7 space-y-5">
            {/* Bio & Buddy Status */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                  Athlete Bio & Community Status
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="text-xs text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                >
                  Edit
                </button>
              </div>
              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800/80">
                "{displayBio}"
              </p>

              {/* Buddy Status & Social Handles Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-zinc-300">
                <div className="inline-flex items-center gap-2 text-emerald-400 font-medium">
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{displayBuddyStatus}</span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 font-mono">
                  {displayInstagram && (
                    <span>IG: @{displayInstagram.replace(/^@/, '')}</span>
                  )}
                  {displayStravaOrSocial && (
                    <span>Social: {displayStravaOrSocial}</span>
                  )}
                  {!displayInstagram && !displayStravaOrSocial && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="text-amber-400/90 hover:text-amber-300 underline cursor-pointer font-sans"
                    >
                      + Add social links
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Training Architecture & Split Details */}
            <div className="space-y-2.5 pt-2 border-t border-zinc-800/70">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                Training Regimen & Specialization
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-400 block">Training Style</span>
                  <span className="text-xs sm:text-sm font-bold text-zinc-100 mt-0.5 block">
                    {displayTrainingStyle}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-400 block">Current Split / Program</span>
                  <span className="text-xs sm:text-sm font-bold text-amber-400 mt-0.5 block truncate">
                    {displaySplit}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-400 block">Primary Goal & Schedule</span>
                  <span className="text-xs sm:text-sm font-bold text-zinc-100 mt-0.5 block">
                    {(userProfile?.primaryGoal || 'Hypertrophy').split('(')[0].trim()} ·{' '}
                    {userProfile?.daysPerWeek || 5} Days/Wk
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-400 block">Target Weakpoint & Setup</span>
                  <span className="text-xs sm:text-sm font-bold text-zinc-100 mt-0.5 block truncate">
                    {userProfile?.focusWeakpoint || 'Upper Chest'} ·{' '}
                    {userProfile?.equipmentAccess || 'Commercial Gym'}
                  </span>
                </div>
              </div>

              {/* Signature / Favorite Lifts */}
              <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 space-y-1">
                <span className="text-[11px] text-zinc-400 block">
                  Signature & Favorite Compound Lifts
                </span>
                <p className="text-xs font-mono text-zinc-200 leading-relaxed">
                  {displayFavoriteLifts}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Verified Personal Records & Body Metrics */}
          <div className="lg:col-span-5 space-y-5">
            {/* Benchmark Personal Records (PRs) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>Showcase Personal Records</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="text-xs text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                >
                  Update PRs
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {defaultPrs.map((pr, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800/90 flex flex-col justify-between"
                  >
                    <span className="text-[11px] text-zinc-400 font-medium truncate">
                      {pr.exercise}
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-amber-400 tabular-nums mt-1">
                      {pr.weight}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Athlete Physique & Biometric Snapshot */}
            <div className="space-y-2.5 pt-2 border-t border-zinc-800/70">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                Athlete Biometric Snapshot
              </h3>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-400 block">Current Weight</span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-zinc-100 tabular-nums mt-0.5 block">
                    {userProfile?.weightKg
                      ? unit === 'kg'
                        ? `${userProfile.weightKg} kg`
                        : `${Math.round(userProfile.weightKg * 2.20462)} lbs`
                      : unit === 'kg'
                      ? '82 kg'
                      : '181 lbs'}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-400 block">Target Weight</span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-emerald-400 tabular-nums mt-0.5 block">
                    {userProfile?.targetWeightKg
                      ? unit === 'kg'
                        ? `${userProfile.targetWeightKg} kg`
                        : `${Math.round(userProfile.targetWeightKg * 2.20462)} lbs`
                      : unit === 'kg'
                      ? '85 kg'
                      : '187 lbs'}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-400 block">Vault Photos</span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-amber-400 tabular-nums mt-0.5 block">
                    {photosCount} {isPro ? '/ ∞' : '/ 3'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ===================================================================== */}
        {/* INTERACTIVE PROFILE EDITOR AREA (Expandable Form to Add/Edit Details) */}
        {/* ===================================================================== */}
        {isEditing && (
          <form
            onSubmit={handleSave}
            className="p-5 sm:p-6 bg-zinc-950/95 border-t border-amber-400/50 space-y-6 animate-in fade-in duration-150"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-800">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-100 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-amber-400" />
                  <span>Customize Your Athlete Social Profile</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Add or update your bio, location, home gym, training style, personal records, and social details
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-semibold border border-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {/* Section 1: Identity, Handle & Motto */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                1. Identity, Handle & Motto
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    placeholder="e.g. Alex Hunter"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Social Handle (@username)
                  </label>
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={e => setUsernameInput(e.target.value)}
                    placeholder="@alex_hunter"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Profile Visibility
                  </label>
                  <select
                    value={visibilityInput}
                    onChange={e =>
                      setVisibilityInput(e.target.value as 'public' | 'connections_only')
                    }
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="public">Public Community Profile</option>
                    <option value="connections_only">Connected Gym Buddies Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">
                  Training Tagline / Motto
                </label>
                <input
                  type="text"
                  value={taglineInput}
                  onChange={e => setTaglineInput(e.target.value.slice(0, 120))}
                  placeholder="e.g. Chasing the 500 lb deadlift · Progressive overload daily"
                  className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-zinc-300">
                    Athlete Bio / About Me
                  </label>
                  <span className="text-[11px] font-mono text-zinc-500">
                    {bioInput.length}/280
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={bioInput}
                  onChange={e => setBioInput(e.target.value.slice(0, 280))}
                  placeholder="Share your lifting background, training goals, split, or what you're working toward..."
                  className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl p-3 text-xs text-zinc-100 focus:outline-none resize-none leading-relaxed"
                />
                <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                  <span className="text-[11px] text-zinc-500">Quick Bio Templates:</span>
                  {BIO_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setBioInput(preset)}
                      className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 cursor-pointer transition-colors"
                    >
                      Template {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 2: Location, Home Gym & Training Schedule */}
            <div className="space-y-3 pt-3 border-t border-zinc-800/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                2. Location, Home Gym & Training Schedule
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    City & State / Province
                  </label>
                  <input
                    type="text"
                    value={cityInput}
                    onChange={e => setCityInput(e.target.value)}
                    placeholder="e.g. Austin, TX"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={countryInput}
                    onChange={e => setCountryInput(e.target.value)}
                    placeholder="e.g. United States"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Home Gym / Training Club
                  </label>
                  <input
                    type="text"
                    value={gymInput}
                    onChange={e => setGymInput(e.target.value)}
                    placeholder="e.g. Ironworks Performance Gym"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Preferred Workout Time
                  </label>
                  <select
                    value={preferredTimeInput}
                    onChange={e => setPreferredTimeInput(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    {PREFERRED_TIME_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Gym Buddy / Spotter Status
                  </label>
                  <select
                    value={buddyStatusInput}
                    onChange={e => setBuddyStatusInput(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    {BUDDY_STATUS_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Years Lifting Experience
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={yearsLiftingInput}
                    onChange={e => setYearsLiftingInput(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Training Style, Split & Signature Lifts */}
            <div className="space-y-3 pt-3 border-t border-zinc-800/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                3. Training Style, Split & Signature Lifts
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Training Discipline
                  </label>
                  <select
                    value={trainingStyleInput}
                    onChange={e => setTrainingStyleInput(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    {TRAINING_STYLE_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Current Workout Split
                  </label>
                  <input
                    type="text"
                    value={splitInput}
                    onChange={e => setSplitInput(e.target.value)}
                    placeholder="e.g. Push / Pull / Legs (6-Day)"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Experience Level
                  </label>
                  <select
                    value={experienceInput}
                    onChange={e => setExperienceInput(e.target.value as ExperienceLevel)}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Training Days / Week
                  </label>
                  <select
                    value={daysPerWeekInput}
                    onChange={e => setDaysPerWeekInput(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    {[2, 3, 4, 5, 6, 7].map(d => (
                      <option key={d} value={d}>
                        {d} Days / Week
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Favorite / Signature Lifts
                  </label>
                  <input
                    type="text"
                    value={favoriteLiftsInput}
                    onChange={e => setFavoriteLiftsInput(e.target.value)}
                    placeholder="e.g. Incline Dumbbell Press · Barbell Squat · Weighted Pull-Ups"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Primary Focus / Weakpoint Specialization
                  </label>
                  <input
                    type="text"
                    value={focusWeakpointInput}
                    onChange={e => setFocusWeakpointInput(e.target.value)}
                    placeholder="e.g. Upper Chest & Rear Delts"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Benchmark Personal Records & Social Handles */}
            <div className="space-y-3 pt-3 border-t border-zinc-800/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                4. Showcase Personal Records (PRs) & Social Handles
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {prInputs.map((pr, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2"
                  >
                    <div>
                      <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-0.5">
                        Lift #{idx + 1} Name
                      </label>
                      <input
                        type="text"
                        value={pr.exercise}
                        onChange={e => handleUpdatePrRow(idx, 'exercise', e.target.value)}
                        placeholder="e.g. Bench Press"
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-0.5">
                        Best Weight / Rep Record
                      </label>
                      <input
                        type="text"
                        value={pr.weight}
                        onChange={e => handleUpdatePrRow(idx, 'weight', e.target.value)}
                        placeholder={`e.g. 120 ${unit}`}
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs font-mono text-amber-400 font-bold focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Instagram Handle (Optional)
                  </label>
                  <input
                    type="text"
                    value={instagramInput}
                    onChange={e => setInstagramInput(e.target.value)}
                    placeholder="e.g. @alexhunter.lifts"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    Strava / TikTok / YouTube Handle (Optional)
                  </label>
                  <input
                    type="text"
                    value={stravaInput}
                    onChange={e => setStravaInput(e.target.value)}
                    placeholder="e.g. strava.com/athletes/alexhunter"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Save / Cancel Footer */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-semibold border border-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer transition-transform active:scale-95"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Save Profile Details</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
