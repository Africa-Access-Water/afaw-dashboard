// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router';
import Loadable from 'src/layouts/full/shared/loadable/Loadable';
import Donations from 'src/views/donations/Donations';
import Donors from 'src/views/donors/Donors';
import Posts from 'src/views/posts/Posts';
import Team from 'src/views/team/Team';
import Projects from 'src/views/projects/Projects';
import Subscriptions from 'src/views/subscriptions/Subscriptions';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';

/* ***Layouts**** */
const FullLayout = Loadable(lazy(() => import('../layouts/full/FullLayout')));
const BlankLayout = Loadable(lazy(() => import('../layouts/blank/BlankLayout')));

// Dashboard
const Dashboard = Loadable(lazy(() => import('../views/dashboards/Dashboard')));

// authentication
const Login = Loadable(lazy(() => import('../views/auth/login/Login')));
const Register = Loadable(lazy(() => import('../views/auth/register/Register')));
const ForgotPassword = Loadable(lazy(() => import('../views/auth/forgot-password/ForgotPassword')));
const ResetPassword = Loadable(lazy(() => import('../views/auth/reset-password/ResetPassword')));
const Error = Loadable(lazy(() => import('../views/auth/error/Error')));

// export
// const ExportPage = Loadable(lazy(() => import('../views/export/ExportPage')));

const Router = [
  {
    path: '/',
    element: <BlankLayout />,
    children: [
      { path: '/', element: <PublicRoute><Login /></PublicRoute> },
      { path: '/auth/login', element: <PublicRoute><Login /></PublicRoute> },
      { path: '/auth/register', element: <PublicRoute><Register /></PublicRoute> },
      { path: '/auth/forgot-password', element: <PublicRoute><ForgotPassword /></PublicRoute> },
      { path: '/auth/reset-password/:resetToken', element: <PublicRoute><ResetPassword /></PublicRoute> },
      { path: '404', element: <Error /> },
      { path: '/auth/404', element: <Error /> },
      { path: '*', element: <Navigate to="/auth/404" /> },
    ],
  },
  {
    path: '/',
    element: <FullLayout />,
    children: [
      {
        path: '/dashboard', exact: true, element: (
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        )
      },
      {
        path: '/projects', exact: true, element: (
          <ProtectedRoute>
            <Projects />
          </ProtectedRoute>
        )
      },
      {
        path: '/donations', exact: true, element: (
          <ProtectedRoute>
            <Donations />
          </ProtectedRoute>
        )
      },
      {
        path: '/subscriptions', exact: true, element: (
          <ProtectedRoute requiredRole="admin">
            <Subscriptions />
          </ProtectedRoute>
        )
      },
      {
        path: '/donors', exact: true, element: (
          <ProtectedRoute>
            <Donors />
          </ProtectedRoute>
        )
      },
      {
        path: '/team', exact: true, element: (
          <ProtectedRoute>
            <Team />
          </ProtectedRoute>
        )
      },
      {
        path: '/posts', exact: true, element: (
          <ProtectedRoute>
            <Posts />
          </ProtectedRoute>
        )
      },
      //Work in progress
      // {
      //   path: '/export', exact: true, element: (
      //     <ProtectedRoute>
      //       <ExportPage />
      //     </ProtectedRoute>
      //   )
      // },
      { path: '*', element: <Navigate to="/auth/404" /> },
    ],
  },
];

const router = createBrowserRouter(Router, { basename: '/' });
export default router;
