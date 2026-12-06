import {
  IonAvatar,
  IonBadge,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonViewWillEnter,
} from '@ionic/react';
import { collection, getDocs } from 'firebase/firestore';
import { useState } from 'react';

import { auth, db } from '../firebase';
import { MIN_MATCH, computeScore } from '../matching';

const Matching: React.FC = () => {
  const [matches, setMatches] = useState<any[]>([]);

  // Compare current user's favorites with all active users and keep scores > 75%
  const load = async () => {
    if (!auth.currentUser) return;
    const snap = await getDocs(collection(db, 'users'));
    const all = snap.docs.map((d) => ({ uid: d.id, ...(d.data() as any) }));
    const me = all.find((u) => u.uid === auth.currentUser?.uid);
    if (!me) return;

    const result = all
      .filter((u) => u.uid !== me.uid && u.active !== false)
      .map((u) => ({ ...u, score: computeScore(me.favorites || [], u.favorites || []) }))
      .filter((u) => u.score > MIN_MATCH)
      .sort((a, b) => b.score - a.score);

    setMatches(result);
  };

  useIonViewWillEnter(() => {
    load();
  });

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>
            Compatibilité ({'>'} {MIN_MATCH}%)
          </IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList>
          {matches.length === 0 && (
            <IonItem>
              <IonLabel className="ion-text-wrap">
                Aucun utilisateur avec une correspondance supérieure à {MIN_MATCH}% pour le moment.
              </IonLabel>
            </IonItem>
          )}
          {matches.map((u) => (
            <IonItem key={u.uid}>
              <IonAvatar slot="start">
                <img src={u.photo || 'https://ionicframework.com/docs/img/demos/avatar.svg'} alt="" />
              </IonAvatar>
              <IonLabel>
                <h2>
                  {u.prenom} {u.nom}
                </h2>
                <p>{u.age} ans</p>
              </IonLabel>
              <IonBadge slot="end" color="success">
                {u.score}%
              </IonBadge>
            </IonItem>
          ))}
        </IonList>
      </IonContent>
    </IonPage>
  );
};

export default Matching;
