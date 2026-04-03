import { db, auth } from '../firebase';
import { 
  collection, doc, setDoc, getDocs, writeBatch, 
  getDocFromServer
} from 'firebase/firestore';

/**
 * Service de gestion du stockage local (localStorage) et Cloud (Firestore)
 * Gère le versionnage, la migration, la robustesse des données et la synchronisation.
 */

const PREFIX = 'ss_'; // Préfixe pour éviter les collisions
const VERSION_KEY = `${PREFIX}app_version`;
const CURRENT_VERSION = '1.2.0';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export class StorageService {
  private static isSyncing = false;

  /**
   * Initialise le stockage et gère les migrations si nécessaire
   */
  static init() {
    const version = localStorage.getItem(VERSION_KEY);
    if (!version) {
      localStorage.setItem(VERSION_KEY, CURRENT_VERSION);
    } else if (version !== CURRENT_VERSION) {
      this.migrate(version, CURRENT_VERSION);
    }
    this.testConnection();
  }

  private static async testConnection() {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if(error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration. The client is offline.");
      }
    }
  }

  private static handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
        tenantId: auth.currentUser?.tenantId,
        providerInfo: auth.currentUser?.providerData.map(provider => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL
        })) || []
      },
      operationType,
      path
    }
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  }

  /**
   * Synchronise les données locales vers le Cloud
   */
  static async syncToCloud(data: Record<string, any>) {
    if (!auth.currentUser || this.isSyncing) return;
    this.isSyncing = true;
    
    try {
      const userId = auth.currentUser.uid;
      const userRef = doc(db, 'users', userId);
      
      // Update user profile
      await setDoc(userRef, {
        uid: userId,
        email: auth.currentUser.email,
        lastSync: new Date().toISOString()
      }, { merge: true });

      // Sync products
      if (data.ss_products) {
        const batch = writeBatch(db);
        data.ss_products.forEach((p: any) => {
          const pRef = doc(db, 'users', userId, 'products', p.id);
          batch.set(pRef, p);
        });
        await batch.commit();
      }

      // Sync sites
      if (data.ss_sites) {
        const batch = writeBatch(db);
        data.ss_sites.forEach((s: any) => {
          const sRef = doc(db, 'users', userId, 'sites', s.id);
          batch.set(sRef, s);
        });
        await batch.commit();
      }

      console.info("Synchronisation Cloud réussie.");
    } catch (error) {
      this.handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser?.uid}`);
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Récupère les données du Cloud vers le local
   */
  static async fetchFromCloud(): Promise<Record<string, any> | null> {
    if (!auth.currentUser) return null;
    
    try {
      const userId = auth.currentUser.uid;
      const data: Record<string, any> = {};

      // Fetch products
      const pSnap = await getDocs(collection(db, 'users', userId, 'products'));
      data.ss_products = pSnap.docs.map(d => d.data());

      // Fetch sites
      const sSnap = await getDocs(collection(db, 'users', userId, 'sites'));
      data.ss_sites = sSnap.docs.map(d => d.data());

      // Fetch history
      const hSnap = await getDocs(collection(db, 'users', userId, 'history'));
      data.ss_history = hSnap.docs.map(d => d.data());

      return data;
    } catch (error) {
      this.handleFirestoreError(error, OperationType.LIST, `users/${auth.currentUser?.uid}`);
      return null;
    }
  }

  /**
   * Logique de migration entre les versions
   */
  private static migrate(from: string, to: string) {
    console.info(`Migration du stockage de ${from} vers ${to}`);
    localStorage.setItem(VERSION_KEY, to);
  }

  /**
   * Récupère une valeur typée du stockage
   */
  static get<T>(key: string, defaultValue: T): T {
    try {
      const fullKey = key.startsWith('ss_') || key === 'isLoggedIn' ? key : `${PREFIX}${key}`;
      const saved = localStorage.getItem(fullKey);
      
      if (saved === null) return defaultValue;
      
      const parsed = JSON.parse(saved);
      
      if (Array.isArray(defaultValue) && !Array.isArray(parsed)) {
        console.warn(`Données corrompues pour ${key}, retour à la valeur par défaut.`);
        return defaultValue;
      }

      if (key === 'ss_products' && !this.validateData(parsed, 'products')) return defaultValue;
      if (key === 'ss_sites' && !this.validateData(parsed, 'sites')) return defaultValue;
      if (key === 'ss_history' && !this.validateData(parsed, 'history')) return defaultValue;
      
      return parsed;
    } catch (error) {
      console.error(`Erreur de lecture du stockage pour la clé: ${key}`, error);
      return defaultValue;
    }
  }

  /**
   * Enregistre une valeur dans le stockage
   */
  static set<T>(key: string, value: T): void {
    try {
      const fullKey = key.startsWith('ss_') || key === 'isLoggedIn' ? key : `${PREFIX}${key}`;
      localStorage.setItem(fullKey, JSON.stringify(value));
    } catch (error) {
      console.error(`Erreur d'écriture dans le stockage pour la clé: ${key}`, error);
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        console.error("Espace de stockage local saturé !");
      }
    }
  }

  /**
   * Supprime une clé spécifique
   */
  static remove(key: string): void {
    const fullKey = key.startsWith('ss_') || key === 'isLoggedIn' ? key : `${PREFIX}${key}`;
    localStorage.removeItem(fullKey);
  }

  /**
   * Réinitialise toutes les données de l'application
   */
  static clearAll(): void {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith(PREFIX) || key === 'isLoggedIn')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
    localStorage.removeItem(VERSION_KEY);
  }

  /**
   * Sauvegarde groupée (batch) pour optimiser les performances
   */
  static saveBatch(data: Record<string, any>): void {
    Object.entries(data).forEach(([key, value]) => {
      this.set(key, value);
    });
    // Trigger cloud sync in background if logged in
    if (auth.currentUser) {
      this.syncToCloud(data);
    }
  }

  /**
   * Crée un point de restauration interne (backup)
   */
  static createInternalBackup(): void {
    try {
      const data: Record<string, any> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(PREFIX) && !key.includes('internal_backup')) {
          data[key] = localStorage.getItem(key);
        }
      }
      
      const dateStr = new Date().toISOString().split('T')[0];
      localStorage.setItem(`${PREFIX}internal_backup_${dateStr}`, JSON.stringify(data));
      
      const backups = Object.keys(localStorage)
        .filter(k => k.includes('internal_backup'))
        .sort();
      
      if (backups.length > 3) {
        backups.slice(0, backups.length - 3).forEach(k => localStorage.removeItem(k));
      }
      console.info("Point de restauration interne créé avec succès.");
    } catch (e) {
      console.error("Échec de la création du point de restauration interne", e);
    }
  }

  /**
   * Vérifie l'intégrité des données critiques
   */
  static validateData(data: any, type: 'products' | 'sites' | 'history'): boolean {
    if (!Array.isArray(data)) return false;
    if (data.length > 0) {
      const first = data[0];
      if (type === 'products' && !first.id) return false;
      if (type === 'sites' && !first.name) return false;
      if (type === 'history' && !first.date) return false;
    }
    return true;
  }
}
