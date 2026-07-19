import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import { AppLayout } from '@/components/layout/AppLayout';
import DashboardPage from '@/pages/dashboard';
import MatchesPage from '@/pages/matches';
import TeamsPage from '@/pages/teams';
import StadiumsPage from '@/pages/stadiums';
import StadiumDetailPage from '@/pages/stadium-detail';
import GatesPage from '@/pages/gates';
import AlertsPage from '@/pages/alerts';

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/matches" component={MatchesPage} />
        <Route path="/teams" component={TeamsPage} />
        <Route path="/stadiums" component={StadiumsPage} />
        <Route path="/stadiums/:id" component={StadiumDetailPage} />
        <Route path="/gates" component={GatesPage} />
        <Route path="/alerts" component={AlertsPage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster position="top-right" theme="system" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
