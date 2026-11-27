import { BarChart3, CloudSnow, FileText, Hourglass, Info, ShieldAlert, Warehouse } from 'lucide-react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, React.ReactNode> = {
  '/': <Hourglass className="h-4 w-4" />,
  '/barn': <Warehouse className="h-4 w-4" />,
  '/storms': <CloudSnow className="h-4 w-4" />,
  '/spreader': <BarChart3 className="h-4 w-4" />,
  '/callouts': <ShieldAlert className="h-4 w-4" />,
  '/mutual-aid': <FileText className="h-4 w-4" />,
  '/about': <Info className="h-4 w-4" />,
};

mountApp(
  {
    ...config,
    nav: config.nav?.map((item) => ({ ...item, icon: icons[item.to] })),
  },
  <App />,
);
