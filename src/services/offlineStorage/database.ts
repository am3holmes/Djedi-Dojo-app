import { DB_NAME, DB_VERSION, STORES } from './types';

let dbInstance: IDBDatabase | null = null;

export const initDatabase = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);

    request.onsuccess = () => {
      dbInstance = request.result;
      // Run migration after database is open
      migrateDataIfNeeded(dbInstance).then(() => resolve(dbInstance!)).catch(reject);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Journal entries store
      if (!db.objectStoreNames.contains(STORES.JOURNAL)) {
        const journalStore = db.createObjectStore(STORES.JOURNAL, { keyPath: 'id' });
        journalStore.createIndex('synced', 'synced', { unique: false });
        journalStore.createIndex('user_id', 'user_id', { unique: false });
      }

      // Check-ins store
      if (!db.objectStoreNames.contains(STORES.CHECKINS)) {
        const checkInStore = db.createObjectStore(STORES.CHECKINS, { keyPath: 'id' });
        checkInStore.createIndex('synced', 'synced', { unique: false });
        checkInStore.createIndex('user_id', 'user_id', { unique: false });
      }

      // Cached audio store
      if (!db.objectStoreNames.contains(STORES.AUDIO)) {
        const audioStore = db.createObjectStore(STORES.AUDIO, { keyPath: 'id' });
        audioStore.createIndex('ritual_id', 'ritual_id', { unique: false });
      }

      // Cached rituals store
      if (!db.objectStoreNames.contains(STORES.RITUALS)) {
        db.createObjectStore(STORES.RITUALS, { keyPath: 'id' });
      }

      // Sync queue store
      if (!db.objectStoreNames.contains(STORES.SYNC_QUEUE)) {
        const syncStore = db.createObjectStore(STORES.SYNC_QUEUE, { keyPath: 'id' });
        syncStore.createIndex('type', 'type', { unique: false });
      }

      // User data store
      if (!db.objectStoreNames.contains(STORES.USER_DATA)) {
        db.createObjectStore(STORES.USER_DATA, { keyPath: 'id' });
      }
    };
  });
};

// Migrate boolean synced values to numbers (0/1) for IndexedDB compatibility
const migrateDataIfNeeded = async (db: IDBDatabase): Promise<void> => {
  const stores = [STORES.JOURNAL, STORES.CHECKINS];
  
  for (const storeName of stores) {
    if (!db.objectStoreNames.contains(storeName)) continue;
    
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.openCursor();
      
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          const record = cursor.value;
          if (typeof record.synced === 'boolean') {
            record.synced = record.synced ? 1 : 0;
            cursor.update(record);
          }
          cursor.continue();
        }
      };
      
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
};

export const getDatabase = async (): Promise<IDBDatabase> => {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
};

export const closeDatabase = () => {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
};
