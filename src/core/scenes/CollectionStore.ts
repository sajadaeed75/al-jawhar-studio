import type { UserSceneCollection } from './scene.schema';

const STORAGE_KEY = 'aljawhar.user_collections.v1';

export class CollectionStore {
  private collections: UserSceneCollection[] = [];
  private readonly storageKey: string;

  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
    this.load();
  }

  public list(): ReadonlyArray<UserSceneCollection> {
    return this.collections;
  }

  public create(name: string): UserSceneCollection {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Collection name cannot be empty.');
    }
    const now = new Date().toISOString();
    const collection: UserSceneCollection = {
      id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      sceneIds: [],
    };
    this.collections = [...this.collections, collection];
    this.save();
    return collection;
  }

  public rename(id: string, nextName: string): UserSceneCollection | null {
    const trimmed = nextName.trim();
    if (!trimmed) {
      throw new Error('Collection name cannot be empty.');
    }
    let updated: UserSceneCollection | null = null;
    this.collections = this.collections.map((c) => {
      if (c.id !== id) return c;
      updated = { ...c, name: trimmed, updatedAt: new Date().toISOString() };
      return updated;
    });
    if (updated) this.save();
    return updated;
  }

  public remove(id: string): boolean {
    const prevLen = this.collections.length;
    this.collections = this.collections.filter((c) => c.id !== id);
    const changed = this.collections.length !== prevLen;
    if (changed) this.save();
    return changed;
  }

  public addScene(collectionId: string, sceneId: string): boolean {
    let changed = false;
    this.collections = this.collections.map((c) => {
      if (c.id !== collectionId || c.sceneIds.includes(sceneId)) return c;
      changed = true;
      return {
        ...c,
        updatedAt: new Date().toISOString(),
        sceneIds: [...c.sceneIds, sceneId],
      };
    });
    if (changed) this.save();
    return changed;
  }

  public removeScene(collectionId: string, sceneId: string): boolean {
    let changed = false;
    this.collections = this.collections.map((c) => {
      if (c.id !== collectionId || !c.sceneIds.includes(sceneId)) return c;
      changed = true;
      return {
        ...c,
        updatedAt: new Date().toISOString(),
        sceneIds: c.sceneIds.filter((id) => id !== sceneId),
      };
    });
    if (changed) this.save();
    return changed;
  }

  private load(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.collections = parsed;
      }
    } catch {
      this.collections = [];
    }
  }

  private save(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.collections));
    } catch {
      // Ignore storage quota issues cleanly
    }
  }
}
