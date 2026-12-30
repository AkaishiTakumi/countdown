import { createBrowserRouter } from 'react-router';
import { CountdownDetailPage } from './pages/CountdownDetailPage';
import { CountdownNewPage } from './pages/CountdownNewPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/countdowns/new',
    element: <CountdownNewPage />,
  },
  {
    path: '/countdowns/:id',
    element: <CountdownDetailPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
