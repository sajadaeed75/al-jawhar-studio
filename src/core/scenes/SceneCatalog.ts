import {
  SCENE_CATEGORIES,
  type JawharSceneManifest,
  type SceneCategory,
  type SceneSearchQuery,
  type UserSceneCollection,
} from './scene.schema';
import { validateSceneManifest, type SceneValidationResult } from './scene.validator';

export class SceneCatalog {
  private readonly scenes = new Map<string, JawharSceneManifest>();

  public registerManifest(manifest: unknown): SceneValidationResult {
    const validation = validateSceneManifest(manifest);
    if (!validation.valid) {
      return validation;
    }
    const validManifest = manifest as JawharSceneManifest;
    this.scenes.set(validManifest.id, validManifest);
    return validation;
  }

  public getById(id: string): JawharSceneManifest | undefined {
    return this.scenes.get(id);
  }

  public count(): number {
    return this.scenes.size;
  }

  public getCategoryCounts(): Record<SceneCategory, number> {
    const counts = {} as Record<SceneCategory, number>;
    for (const cat of SCENE_CATEGORIES) {
      counts[cat.id] = 0;
    }
    for (const scene of this.scenes.values()) {
      counts[scene.category] += 1;
    }
    return counts;
  }

  public search(
    query: SceneSearchQuery,
    collections: ReadonlyArray<UserSceneCollection> = []
  ): JawharSceneManifest[] {
    const text = (query.text ?? '').trim().toLowerCase();
    const category = query.category ?? 'all';
    const aspectRatio = query.aspectRatio ?? 'all';

    let allowedIds: Set<string> | null = null;
    if (query.collectionId) {
      const col = collections.find((c) => c.id === query.collectionId);
      allowedIds = new Set(col ? col.sceneIds : []);
    }

    const out: JawharSceneManifest[] = [];
    for (const scene of this.scenes.values()) {
      if (category !== 'all' && scene.category !== category) continue;
      if (aspectRatio !== 'all' && scene.preview.aspectRatio !== aspectRatio) continue;
      if (allowedIds && !allowedIds.has(scene.id)) continue;

      if (text.length > 0) {
        const haystack = [scene.title, scene.id, scene.category, ...scene.tags].join(' ').toLowerCase();
        if (!haystack.includes(text)) continue;
      }

      out.push(scene);
    }
    return out;
  }
}
