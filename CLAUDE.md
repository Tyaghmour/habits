# Habit Tracker PWA

Personal, installable PWA that tracks school, fitness, body, nutrition, sleep, habits and side projects, with a daily check-in at its centre. Runs fully offline on the phone, hosted free on GitHub Pages. No account, no server.

## How to work with me
- I'm learning React and TypeScript. After each step, explain briefly what you did and why.
- Plan before writing code for anything bigger than a small fix.
- Work one roadmap phase at a time. Stop when a phase is done so I can test it on my phone.
- Commit when something works, with a clear message.

## Design principles
- Logging any item takes under 10 seconds: big tap targets (min 44 px), sensible defaults, little typing.
- The evening check-in is the main daily ritual; everything else is optional quick logs.
- All data stays on the device, with JSON export/import for backups.
- Gym lifts are logged in Hevy and imported by CSV. Do not build a workout logger.
- Dark theme by default. One accent colour per pillar: school #5B8DEF, fitness #F5A524, projects #2DD4BF, sleep #A78BFA, habits #22C55E. Font: Inter.

## Tech stack
| Layer | Choice |
| --- | --- |
| Build tool | Vite |
| UI | React + TypeScript |
| Styling | Tailwind CSS |
| Storage | Dexie (IndexedDB) |
| Offline + install | vite-plugin-pwa (Workbox) |
| Charts | Recharts |
| CSV import | PapaParse |
| Hosting | GitHub Pages via GitHub Actions |

- Call `navigator.storage.persist()` on first launch.
- `vite.config.ts` needs `base: '/<repo-name>/'` for GitHub Pages.

## Navigation
Bottom tab bar: Home, Habits, Log, Insights, Settings. The check-in opens from a card on Home. The weekly review opens from a Sunday banner on Home and Insights.

## Screens
- **Home**: check-in card (until done for the day), running timer banner, quick-log buttons (weight, study timer, project timer, workout/walk), today's summary per pillar, check-in streak.
- **Daily check-in**: full-screen quiz, one question per screen, progress bar, back and close buttons, group label in the group's colour. Tapping an answer advances immediately. Hour questions use big −/+ buttons and a Next button. Last screen: two optional text fields and Save, then a "Check-in saved" summary. Can be filled for today or yesterday only.
- **Habits**: daily checklist, tap to toggle, per-habit streak, progress bar, weekly strip (all / some / none done per day), add habit.
- **Log**: weight entry (shows 7-day average), study timer with course chips, project timer with project chips, calisthenics / walk quick log.
- **Insights**: week/month toggle, day-rating trend, correlation cards (only once a factor has 14+ days of data), weekly progress per pillar, weight 7-day average trend.
- **Weekly review**: last week's goals (hit/missed), week in numbers, two reflection questions, 1–3 goals per pillar for next week.
- **Settings**: edit check-in questions, targets (protein, sleep), courses and projects, habits, Hevy CSV import, JSON export/import, last-backup date with a reminder after 14 days.

## Daily check-in questions (default set, editable)
| id | Question | Input | Group |
| --- | --- | --- | --- |
| day | How happy are you with your day? | 1–10 tap grid | Ratings |
| energy | How was your energy? | 1–10 tap grid | Ratings |
| mood | How was your mood? | 1–10 tap grid | Ratings |
| stress | How stressed were you? (lower is better) | 1–10 tap grid | Ratings |
| focus | How focused were you? | 1–10 tap grid | Ratings |
| sleepHours | Hours of sleep | stepper, 0.5 h | Body |
| sleepQuality | How well did you sleep? | great / good / okay / poor / terrible | Body |
| protein | Did you hit your protein? | yes / partly / no | Body |
| onTrack | Did you eat on track? | yes / partly / no | Body |
| trained | Did you train today? | gym / calisthenics / rest | Body |
| walk | Walked 30+ min? | yes / no | Body |
| studyHours | Hours studied | stepper, pre-filled from timers | Mind and time |
| projectHours | Time on side projects | stepper, pre-filled from timers | Mind and time |
| screen | Phone time | under 2 h / 2–4 h / over 4 h | Mind and time |
| social | Meaningful social time? | yes / no | Mind and time |
| win, improve | One win; one thing to do better | optional text | Reflection |

Each question has a stable id so renaming it keeps its history.

## Data model (Dexie tables)
| Table | Key fields | Notes |
| --- | --- | --- |
| checkins | date (YYYY-MM-DD), answers {questionId: value}, win, improve, createdAt | One row per day |
| questions | id, label, type (scale / choice / number / text), options, order, active | |
| weights | date, kg | 7-day average computed, not stored |
| sessions | id, kind (study / project / walk / calisthenics), target, start, end, minutes, note | Timers save start time first so closing the app never loses a session |
| workouts | id (Hevy title + start time), date, exercises [{name, sets [{kg, reps}]}] | From Hevy CSV; skip duplicates by id |
| habits | id, name, timeOfDay, activeDays, order, archived | Archive instead of delete |
| habitLogs | date, habitId, done | Streaks count only active days |
| weeklyReviews | weekStart, goals [{pillar, text, target?, hit}], wentWell, gotInWay, createdAt | Goals with a target are checked automatically from tracked data |
| settings | key, value | Protein target, sleep target, courses, projects, last backup date |

## Roadmap
1. **Skeleton**: Vite + React + TS, Tailwind, bottom tab bar with empty pages, Dexie database, PWA manifest and service worker, GitHub Pages deploy. Done when the empty app installs on the phone and opens offline.
2. **Daily check-in**: questions table with defaults, full-screen quiz flow, today/yesterday rule, Home card.
3. **Quick logs**: weight, study and project timers that survive closing the app, calisthenics and walk logs, settings for courses, projects and targets.
4. **Hevy import and backups**: CSV import with duplicate skipping, JSON export/import, persistent storage, backup reminder.
5. **Insights**: weekly pillar summaries, weight trend, day-rating trend, correlation cards, streaks.
6. **Habits and weekly review**: Habits tab with streaks and active days, weekly review flow, Sunday banner.

Out of scope for now: BJJ, cloud sync, push notifications, Hevy API.
