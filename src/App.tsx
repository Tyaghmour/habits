import { useState } from 'react'
import TabBar, { type Tab } from './components/TabBar.tsx'
import Home from './pages/Home.tsx'
import Habits from './pages/Habits.tsx'
import Log from './pages/Log.tsx'
import Insights from './pages/Insights.tsx'
import Settings from './pages/Settings.tsx'

const PAGES: Record<Tab, () => React.JSX.Element> = {
  home: Home,
  habits: Habits,
  log: Log,
  insights: Insights,
  settings: Settings,
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const CurrentPage = PAGES[tab]

  return (
    <>
      <CurrentPage />
      <TabBar active={tab} onChange={setTab} />
    </>
  )
}
