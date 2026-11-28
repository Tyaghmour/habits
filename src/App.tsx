import { useEffect, useState } from 'react'
import TabBar, { type Tab } from './components/TabBar.tsx'
import CheckIn from './checkin/CheckIn.tsx'
import { ensureDefaultQuestions } from './db/defaultQuestions.ts'
import type { DateKey } from './db/db.ts'
import Home from './pages/Home.tsx'
import Habits from './pages/Habits.tsx'
import Log from './pages/Log.tsx'
import Insights from './pages/Insights.tsx'
import Settings from './pages/Settings.tsx'

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  // Which day's check-in is open (null = closed). Lives here so it covers the whole screen.
  const [checkinDate, setCheckinDate] = useState<DateKey | null>(null)

  useEffect(() => {
    ensureDefaultQuestions()
  }, [])

  return (
    <>
      {tab === 'home' && <Home onOpenCheckin={setCheckinDate} />}
      {tab === 'habits' && <Habits />}
      {tab === 'log' && <Log />}
      {tab === 'insights' && <Insights />}
      {tab === 'settings' && <Settings />}
      <TabBar active={tab} onChange={setTab} />
      {checkinDate && <CheckIn date={checkinDate} onClose={() => setCheckinDate(null)} />}
    </>
  )
}
