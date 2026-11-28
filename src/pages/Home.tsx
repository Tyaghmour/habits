import Page, { ComingSoon } from '../components/Page.tsx'

export default function Home() {
  return (
    <Page title="Home">
      <ComingSoon phase={2} accent="var(--color-school)" />
    </Page>
  )
}
