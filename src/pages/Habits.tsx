import Page, { ComingSoon } from '../components/Page.tsx'

export default function Habits() {
  return (
    <Page title="Habits">
      <ComingSoon phase={6} accent="var(--color-habits)" />
    </Page>
  )
}
