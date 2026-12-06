import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonViewWillEnter,
} from '@ionic/react';
import { signOut } from 'firebase/auth';
import { addDoc, collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';

import { auth, db } from '../firebase';

const Admin: React.FC = () => {
  const [title, setTitle] = useState('');
  const [poster, setPoster] = useState('');
  const [year, setYear] = useState('');
  const [genres, setGenres] = useState('');
  const [actors, setActors] = useState('');
  const [users, setUsers] = useState<any[]>([]);

  // Fetch all users from Firestore for activation management
  const fetchUsers = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'users'));
      return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as any) }));
    } catch (err) {
      console.error('Failed to load users:', err);
      return [];
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchUsers().then((list) => {
      if (active) setUsers(list);
    });
    return () => {
      active = false;
    };
  }, [fetchUsers]);

  useIonViewWillEnter(() => {
    fetchUsers().then(setUsers);
  });

  // Add a custom movie to the shared Firestore collection
  const addMovie = async () => {
    if (!title.trim()) return;
    try {
      await addDoc(collection(db, 'movies'), {
        title: title.trim(),
        poster: poster.trim(),
        year: year.trim(),
        genres: genres
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        actors: actors
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setTitle('');
      setPoster('');
      setYear('');
      setGenres('');
      setActors('');
      alert('Film ajouté à la base de départ !');
    } catch (err: any) {
      alert("Erreur lors de l'ajout : " + (err.message || err));
    }
  };

  // Toggle user active status without deleting the user document
  const toggleUser = async (u: any) => {
    try {
      await updateDoc(doc(db, 'users', u.uid), { active: u.active === false });
      const list = await fetchUsers();
      setUsers(list);
    } catch (err: any) {
      alert('Erreur lors de la mise à jour : ' + (err.message || err));
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Administration</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => signOut(auth)}>Déconnexion</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList>
          <IonListHeader>Ajouter un film à la base</IonListHeader>
          <IonItem>
            <IonInput label="Titre" value={title} onIonInput={(e) => setTitle(e.detail.value ?? '')} />
          </IonItem>
          <IonItem>
            <IonInput label="URL de l'affiche" value={poster} onIonInput={(e) => setPoster(e.detail.value ?? '')} />
          </IonItem>
          <IonItem>
            <IonInput label="Année" value={year} onIonInput={(e) => setYear(e.detail.value ?? '')} />
          </IonItem>
          <IonItem>
            <IonInput
              label="Genres (séparés par virgule)"
              value={genres}
              onIonInput={(e) => setGenres(e.detail.value ?? '')}
            />
          </IonItem>
          <IonItem>
            <IonInput
              label="Acteurs (séparés par virgule)"
              value={actors}
              onIonInput={(e) => setActors(e.detail.value ?? '')}
            />
          </IonItem>
          <IonButton expand="block" className="ion-margin" onClick={addMovie}>
            Ajouter le film
          </IonButton>

          <IonListHeader>Gestion des utilisateurs</IonListHeader>
          {users.map((u) => (
            <IonItem key={u.uid}>
              <IonLabel>
                <h2>
                  {u.prenom} {u.nom}
                </h2>
                <p>
                  {u.email} — {u.active === false ? 'Désactivé' : 'Actif'}
                </p>
              </IonLabel>
              <IonButton slot="end" color={u.active === false ? 'success' : 'danger'} onClick={() => toggleUser(u)}>
                {u.active === false ? 'Activer' : 'Désactiver'}
              </IonButton>
            </IonItem>
          ))}
        </IonList>
      </IonContent>
    </IonPage>
  );
};

export default Admin;
