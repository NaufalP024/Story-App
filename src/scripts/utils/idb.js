import { openDB } from "idb";

const DB_NAME = "story-dicoding-db";
const DB_VERSION = 3; // Naikkan versi biar store baru dibuat
const STORE_NAME = "stories";
const DELETED_STORE = "deleted-stories";
const PENDING_STORE = "pending-stories";
const FAVORITE_STORE = "favorites";

const dbPromise = openDB(DB_NAME, DB_VERSION, {
  upgrade(db) {
    // ===== Store utama untuk story =====
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.createObjectStore(STORE_NAME, { keyPath: "id" });
    }

    // ===== Store untuk menyimpan ID story yang dihapus lokal =====
    if (!db.objectStoreNames.contains(DELETED_STORE)) {
      db.createObjectStore(DELETED_STORE, { keyPath: "id" });
    }

    // ===== Store untuk story pending upload =====
    if (!db.objectStoreNames.contains(PENDING_STORE)) {
      db.createObjectStore(PENDING_STORE, {
        keyPath: "tempId",
        autoIncrement: true,
      });
    }

    // ===== Store baru untuk story favorit =====
    if (!db.objectStoreNames.contains(FAVORITE_STORE)) {
      db.createObjectStore(FAVORITE_STORE, { keyPath: "id" });
    }
  },
});

const IdbHelper = {
  // ======================= STORY UTAMA ======================= //
  async getAllStories() {
    return (await dbPromise).getAll(STORE_NAME);
  },

  async putStories(stories) {
    const db = await dbPromise;
    const tx = db.transaction(STORE_NAME, "readwrite");
    stories.forEach((story) => tx.store.put(story));
    await tx.done;
  },

  async deleteStory(id) {
    const db = await dbPromise;
    await db.delete(STORE_NAME, id);
  },

  async clearAllStories() {
    const db = await dbPromise;
    await db.clear(STORE_NAME);
  },

  // ======================= DELETED STORY ======================= //
  async addDeletedStoryId(id) {
    const db = await dbPromise;
    await db.put(DELETED_STORE, { id });
  },

  async getDeletedStoryIds() {
    const all = await (await dbPromise).getAll(DELETED_STORE);
    return all.map((i) => i.id);
  },

  // ======================= PENDING STORY ======================= //
  async addPendingStory(story) {
    const db = await dbPromise;
    const tx = db.transaction(PENDING_STORE, "readwrite");
    const id = await tx.store.put(story);
    await tx.done;
    return id;
  },

  async getAllPendingStories() {
    return (await dbPromise).getAll(PENDING_STORE);
  },

  async deletePendingStory(tempId) {
    const db = await dbPromise;
    await db.delete(PENDING_STORE, tempId);
  },

  async clearPendingStories() {
    const db = await dbPromise;
    await db.clear(PENDING_STORE);
  },

  // ======================= FAVORITE STORY ======================= //
  async addFavorite(story) {
    const db = await dbPromise;
    await db.put(FAVORITE_STORE, story);
  },

  async removeFavorite(id) {
    const db = await dbPromise;
    await db.delete(FAVORITE_STORE, id);
  },

  async getAllFavorites() {
    return (await dbPromise).getAll(FAVORITE_STORE);
  },

  async isFavorite(id) {
    const db = await dbPromise;
    const story = await db.get(FAVORITE_STORE, id);
    return !!story;
  },
};

export default IdbHelper;
