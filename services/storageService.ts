
/**
 * Service de gestion du stockage local (localStorage)
 * Gère le versionnage, la migration et la robustesse des données.
 */

const PREFIX = 'ss_'; // Préfixe pour éviter les collisions
const VERSION_KEY = `${PREFIX}app_version`;
const CURRENT_VERSION = '1.1.0';

export class StorageService {
  /**
   * Initialise le stockage et gère les migrations si nécessaire
   */
  static init() {
    const version = localStorage.getItem(VERSION_KEY);
    if (!version) {
      // Première installation ou version non marquée
      localStorage.setItem(VERSION_KEY, CURRENT_VERSION);
    } else if (version !== CURRENT_VERSION) {
      this.migrate(version, CURRENT_VERSION);
    }
  }

  /**
   * Logique de migration entre les versions
   */
  private static migrate(from: string, to: string) {
    console.info(`Migration du stockage de ${from} vers ${to}`);
    
    // Exemple de migration : si on passe de 1.0.0 à 1.1.0
    // On pourrait transformer certaines structures de données ici
    
    localStorage.setItem(VERSION_KEY, to);
  }

  /**
   * Récupère une valeur typée du stockage
   */
  static get<T>(key: string, defaultValue: T): T {
    try {
      // On gère les clés historiques (certaines ont ss_, d'autres non)
      const fullKey = key.startsWith('ss_') || key === 'isLoggedIn' ? key : `${PREFIX}${key}`;
      const saved = localStorage.getItem(fullKey);
      
      if (saved === null) return defaultValue;
      
      const parsed = JSON.parse(saved);
      
      // Validation basique : si on attend un tableau et qu'on reçoit autre chose
      if (Array.isArray(defaultValue) && !Array.isArray(parsed)) {
        console.warn(`Données corrompues pour ${key}, retour à la valeur par défaut.`);
        return defaultValue;
      }

      // Validation spécifique pour les données critiques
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
        // On pourrait déclencher une notification globale ici si on avait accès au système de notification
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
  }

  /**
   * Crée un point de restauration interne (backup)
   * Limité aux 3 derniers jours pour ne pas saturer le stockage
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
      
      // Nettoyage des anciens backups (on garde les 3 plus récents)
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
    
    // Validation minimale selon le type
    if (data.length > 0) {
      const first = data[0];
      if (type === 'products' && !first.id) return false;
      if (type === 'sites' && !first.name) return false;
      if (type === 'history' && !first.date) return false;
    }
    
    return true;
  }
}
