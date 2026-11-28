import { Suspense, lazy, useEffect, useState } from 'react'
import TabBar, { type Tab } from './components/TabBar.tsx'
import CheckIn from './checkin/CheckIn.tsx'
import WeeklyReview from './review/WeeklyReview.tsx'
import { ensureDefaultQuestions } from './db/defaultQuestions.ts'
import type { DateKey } from './db/db.ts'
import Home from './pages/Home.tsx'
import Habits from './pages/Habits.tsx'
import Log, { type LogSection } from './pages/Log.tsx'
import Settings from './pages/Settings.tsx'

// Insights pulls in the chart library, so it's loaded only when first opened.
const Insights = lazy(() => import('./pages/Insights.tsx'))

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [logSection, setLogSection] = useState<LogSection | undefined>()
  // Full-screen flows live here so they cover the tab bar. null = closed.
  const [checkinDate, setCheckinDate] = useState<DateKey | null>(null)
  const [reviewWeek, setReviewWeek] = useState<DateKey | null>(null)

  useEffect(() => {
    ensureDefaultQuestions()
  }, [])

  // Scroll to top when switching tabs (the Log tab may then scroll to a section).
  const navigate = (t: Tab, section?: LogSection) => {
    setLogSection(section)
    setTab(t)
    window.scrollTo(0, 0)
  }

  return (
    <>
      {tab === 'home' && <Home onOpenCheckin={setCheckinDate} onOpenReview={setReviewWeek} onNavigate={navigate} />}
      {tab === 'habits' && <Habits />}
      {tab === 'log' && <Log section={logSection} />}
      {tab === 'insights' && (
        <Suspense fallback={null}>
          <Insights onOpenReview={setReviewWeek} />
        </Suspense>
      )}
      {tab === 'settings' && <Settings />}
      <TabBar active={tab} onChange={(t) => navigate(t)} />
      {checkinDate && <CheckIn date={checkinDate} onClose={() => setCheckinDate(null)} />}
      {reviewWeek && <WeeklyReview weekStart={reviewWeek} onClose={() => setReviewWeek(null)} />}
    </>
  )
}
