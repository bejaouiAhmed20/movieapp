import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSearchbar,
  IonThumbnail,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { signOut } from 'firebase/auth';
import { arrayUnion, collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';

import { auth, db } from '../firebase';
import { FALLBACK_MOVIES, TMDB_IMG_URL, getMovieDetails, getPopularMovies, searchMovies } from '../tmdb';

const Home: React.FC = () => {
  const [movies, setMovies] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Load movies from TMDB (popular or search) and merge with admin-added movies from Firestore
  const fetchMovies = useCallback(async (query = '') => {
    let tmdbList: any[];
    try {
      const data = query.trim() ? await searchMovies(query.trim()) : await getPopularMovies(1);
      tmdbList = (data?.results || []).map((m) => ({
        id: 'tmdb' + m.id,
        tmdbId: m.id,
        title: m.title,
        poster: m.poster_path ? `${TMDB_IMG_URL}${m.poster_path}` : '',
        year: (m.release_date || '').slice(0, 4),
        custom: false,
      }));
    } catch {
      const q = query.toLowerCase().trim();
      tmdbList = q ? FALLBACK_MOVIES.filter((m) => m.title.toLowerCase().includes(q)) : FALLBACK_MOVIES;
    }

    try {
      const snap = await getDocs(collection(db, 'movies'));
      const adminMovies = snap.docs
        .map((d) => ({ id: d.id, ...d.data(), custom: true }) as any)
        .filter((m) => !query || m.title?.toLowerCase().includes(query.toLowerCase()));
      return [...adminMovies, ...tmdbList];
    } catch {
      return tmdbList;
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchMovies().then((list) => {
      if (active) setMovies(list);
    });
    return () => {
      active = false;
    };
  }, [fetchMovies]);

  const handleSearch = async (val: string) => {
    setSearchQuery(val);
    const list = await fetchMovies(val);
    setMovies(list);
  };

  // Add selected movie (with genres and top 5 actors) to user's Firestore favorites
  const addFavorite = async (m: any) => {
    if (!auth.currentUser) return;
    try {
      let fav: any;
      if (m.custom) {
        fav = {
          id: m.id,
          title: m.title,
          poster: m.poster || '',
          year: m.year,
          genres: m.genres || [],
          actors: m.actors || [],
        };
      } else {
        const d = await getMovieDetails(m.tmdbId);
        fav = {
          id: m.id,
          title: d.title || m.title,
          poster: d.poster_path ? `${TMDB_IMG_URL}${d.poster_path}` : m.poster || '',
          year: (d.release_date || m.year || '').slice(0, 4),
          genres: d.genres ? d.genres.map((g) => g.name) : [],
          actors: d.credits?.cast ? d.credits.cast.slice(0, 5).map((a) => a.name) : [],
        };
      }
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        favorites: arrayUnion(fav),
      });
      alert('Ajouté aux favoris !');
    } catch (err: any) {
      console.error('Failed to add favorite:', err);
      alert('Erreur: ' + (err.message || err));
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Films</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => signOut(auth)}>Déconnexion</IonButton>
          </IonButtons>
        </IonToolbar>
        <IonToolbar>
          <IonSearchbar
            value={searchQuery}
            placeholder="Rechercher un film..."
            debounce={400}
            onIonInput={(e) => handleSearch(e.detail.value ?? '')}
          />
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList>
          {movies.map((m) => (
            <IonItem key={m.id}>
              {m.poster && (
                <IonThumbnail slot="start">
                  <img src={m.poster} alt={m.title} />
                </IonThumbnail>
              )}
              <IonLabel>
                <h2>{m.title}</h2>
                <p>{m.year}</p>
              </IonLabel>
              <IonButton slot="end" onClick={() => addFavorite(m)}>
                ♥
              </IonButton>
            </IonItem>
          ))}
        </IonList>
      </IonContent>
    </IonPage>
  );
};

export default Home;
