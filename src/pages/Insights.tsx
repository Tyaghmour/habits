import Page, { ComingSoon } from '../components/Page.tsx'

export default function Insights() {
  return (
    <Page title="Insights">
      <ComingSoon phase={5} accent="var(--color-sleep)" />
    </Page>
  )
}
