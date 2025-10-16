import { getFundNames } from '@/actions/actions';
import AutomationCTA from '@/components/dashboard/AutomationCTA';
import DateRangeFilter from '@/components/dashboard/DateRangeFilter';
import Explainer from '@/components/dashboard/Explainer';
import Faq from '@/components/dashboard/Faq';
import FundCardsList from '@/components/dashboard/FundCardsList';
import FundSelectionWidget from '@/components/dashboard/FundSelectionWidget';
import { Button } from '@/components/ui/button';
import { formatFundName } from '@/lib/utils';
import { stackServerApp } from '@/stack/server';
import Link from 'next/link';

const Dashboard = async () => {
  const fundNames = (await getFundNames()).map(fundName => ({
    ...fundName,
    displayName: formatFundName(fundName.name),
  }));
  const isLoggedIn = !!(await stackServerApp.getUser());

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-3xl font-bold text-brand mb-2">Rezz</h1>
            <p className="text-foreground/70">
              Smart mutual fund performance analysis and automation
            </p>
          </div>
          {isLoggedIn && (
            <Link href="/handler/signout">
              <Button className="ml-auto" size="sm">
                Logout
              </Button>
            </Link>
          )}
        </div>
        <p className="text-foreground/70 mb-6 text-sm">
          Lorem ipsum dolor sit, amet consectetur adipisicing elit. Dolores ex
          impedit quae, et quis vitae quia sit placeat debitis? Temporibus
          quaerat ullam perferendis sapiente nulla quibusdam dolores veniam
          dolorum molestias? Lorem ipsum dolor sit, amet consectetur adipisicing
          elit. Quae sint laborum exercitationem quod itaque quam at placeat
          architecto voluptatem natus repellat necessitatibus magni harum porro
          commodi consequatur, amet vitae libero?
        </p>

        <FundSelectionWidget fundNames={fundNames} />

        <DateRangeFilter />

        <AutomationCTA selectedFunds={fundNames.slice(0, 2)} />

        <FundCardsList />

        <Explainer />

        <Faq />
      </div>
    </div>
  );
};

export default Dashboard;
