import './index.css';
import { router } from './routes';
import { AppProvider } from './context/AppContext';
import { RouterProvider } from "react-router-dom";
import { Toaster } from "sonner";

import { useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { NotificationProvider } from './context/NotificationContext';

import { setupIonicReact, IonApp } from '@ionic/react';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
/* Commented out because they conflict with Tailwind CSS preflight and break existing UI styling */
// import '@ionic/react/css/normalize.css';
// import '@ionic/react/css/structure.css';
// import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
// import '@ionic/react/css/padding.css';
// import '@ionic/react/css/float-elements.css';
// import '@ionic/react/css/text-alignment.css';
// import '@ionic/react/css/text-transformation.css';
// import '@ionic/react/css/flex-utils.css';
// import '@ionic/react/css/display.css';

setupIonicReact();

export default function App() {
  useEffect(() => {
    const initBackButton = async () => {
      await CapApp.addListener('backButton', () => {
        const path = window.location.pathname;
        if (path === '/home' || path === '/' || path === '/login') {
          CapApp.exitApp();
        } else {
          window.history.back();
        }
      });
    };
    initBackButton();
  }, []);
  return (
    <IonApp>
      <AppProvider>
        <NotificationProvider>
          <Toaster richColors position="top-center" />
          <RouterProvider router={router} />
        </NotificationProvider>
      </AppProvider>
    </IonApp>
  );
}