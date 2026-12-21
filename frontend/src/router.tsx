import { createBrowserRouter } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RequireProfile } from './components/RequireProfile';
import { EffortPage } from './pages/EffortPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlannerPage } from './pages/PlannerPage';
import { PlanPage } from './pages/PlanPage';
import { ProductsPage } from './pages/ProductsPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'inscription', element: <ProfilePage mode="create" /> },
      { path: 'connexion', element: <LoginPage /> },
      { path: 'profil', element: <RequireProfile><ProfilePage mode="edit" /></RequireProfile> },
      { path: 'plan', element: <RequireProfile><PlannerPage /></RequireProfile> },
      { path: 'plans/:planId', element: <RequireProfile><PlanPage /></RequireProfile> },
      { path: 'produits', element: <RequireProfile><ProductsPage /></RequireProfile> },
      { path: 'effort/:planId', element: <RequireProfile><EffortPage /></RequireProfile> },
      { path: 'historique', element: <RequireProfile><HistoryPage /></RequireProfile> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
