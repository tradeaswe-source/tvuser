import { PieChart } from 'lucide-react';
import { portfolioApi } from '../../api/products';
import { Page, Empty, useLoader } from './ui';
import { StocksPanel } from './Stocks';

/** Investing: the stocks portfolio. */
export default function Investing() {
  const summary = useLoader(() => portfolioApi.summary(), []);
  const stocksOn = summary.data?.features?.stocks !== false;

  return (
    <Page title="Investing" subtitle="Build a portfolio of stocks." icon={PieChart}>
      {stocksOn ? <StocksPanel /> : <div className="dash-panel"><Empty icon={PieChart} title="Stocks are not available right now" text="Check back soon." /></div>}
      <p className="text-xs text-neutral-500 mt-6">Investments carry risk. Values can go down as well as up.</p>
    </Page>
  );
}
