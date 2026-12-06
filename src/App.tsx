import {
  IonApp,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact,
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { film, heart, people, settings } from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { Navigate, Route } from 'react-router-dom';

import { auth, db } from './firebase';
import Admin from './pages/Admin';
import Favorites from './pages/Favorites';
import Home from './pages/Home';
import Login from './pages/Login';
import Matching from './pages/Matching';
import Register from './pages/Register';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import './theme/variables.css';

setupIonicReact();

const App: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState('user');
  const [loading, setLoading] = useState(true);

  // Listen for Firebase auth state changes and load user role/status
  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      let currentUser: any = u;
      let nextRole = 'user';

      if (u) {
        const emailIsAdmin = Boolean(u.email && u.email.toLowerCase().includes('admin'));
        nextRole = emailIsAdmin ? 'admin' : 'user';

        try {
          const snap = await getDoc(doc(db, 'users', u.uid));
          const data = snap.data();

          // Sign out immediately if the admin deactivated this account
          if (data && data.active === false) {
            await signOut(auth);
            alert("Votre compte a été désactivé par l'administrateur.");
            currentUser = null;
            nextRole = 'user';
          } else if (data?.role === 'admin' || emailIsAdmin) {
            nextRole = 'admin';
          }
        } catch (err) {
          console.error('Failed to load user profile:', err);
        }
      }

      setRole(nextRole);
      setUser(currentUser);
      setLoading(false);
    });
  }, []);

  if (loading) return <IonApp />;

  return (
    <IonApp>
      <IonReactRouter>
        {user ? (
          <IonTabs>
            <IonRouterOutlet>
              <Route path="/home" element={<Home />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/matching" element={<Matching />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<Navigate to="/home" replace />} />
            </IonRouterOutlet>
            <IonTabBar slot="bottom">
              <IonTabButton tab="home" href="/home">
                <IonIcon icon={film} />
                <IonLabel>Films</IonLabel>
              </IonTabButton>
              <IonTabButton tab="favorites" href="/favorites">
                <IonIcon icon={heart} />
                <IonLabel>Favoris</IonLabel>
              </IonTabButton>
              <IonTabButton tab="matching" href="/matching">
                <IonIcon icon={people} />
                <IonLabel>Matching</IonLabel>
              </IonTabButton>
              {role === 'admin' && (
                <IonTabButton tab="admin" href="/admin">
                  <IonIcon icon={settings} />
                  <IonLabel>Admin</IonLabel>
                </IonTabButton>
              )}
            </IonTabBar>
          </IonTabs>
        ) : (
          <IonRouterOutlet>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </IonRouterOutlet>
        )}
      </IonReactRouter>
    </IonApp>
  );
};

export default App;
