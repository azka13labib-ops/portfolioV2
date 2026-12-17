import { PortfolioUI } from './PortfolioUI'

type AzkaOSProps = {
  onBack?: () => void
}

export function AzkaOS({ onBack }: AzkaOSProps) {
  return <PortfolioUI mode="monitor" onBackToDesk={onBack} />
}
