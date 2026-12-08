import { SCENE_CATEGORIES, type JawharSceneManifest } from './scene.schema';

export interface SceneValidationIssue {
  field: string;
  message: string;
}

export interface SceneValidationResult {
  valid: boolean;
  issues: SceneValidationIssue[];
}

const VALID_CATEGORIES = new Set(SCENE_CATEGORIES.map((c) => c.id));
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function validateSceneManifest(candidate: unknown): SceneValidationResult {
  const issues: SceneValidationIssue[] = [];

  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, issues: [{ field: 'root', message: 'Manifest must be a JSON object.' }] };
  }

  const m = candidate as Partial<JawharSceneManifest>;

  if (m.schemaVersion !== '2.0') {
    issues.push({ field: 'schemaVersion', message: 'Expected schemaVersion "2.0".' });
  }
  if (!m.id || typeof m.id !== 'string' || !/^[a-z0-9-]+$/.test(m.id)) {
    issues.push({ field: 'id', message: 'Scene id must be non-empty lowercase kebab-case.' });
  }
  if (!m.title || typeof m.title !== 'string' || m.title.trim().length < 2) {
    issues.push({ field: 'title', message: 'Scene title is required.' });
  }
  if (!m.category || !VALID_CATEGORIES.has(m.category)) {
    issues.push({ field: 'category', message: 'Invalid or unsupported scene category.' });
  }
  if (typeof m.minAeVersion !== 'number' || m.minAeVersion < 22) {
    issues.push({ field: 'minAeVersion', message: 'minAeVersion must be >= 22 (AE 2022+).' });
  }
  if (!m.aepRelativePath || typeof m.aepRelativePath !== 'string' || !/\.aepx?$/i.test(m.aepRelativePath)) {
    issues.push({ field: 'aepRelativePath', message: 'aepRelativePath must point to an .aep or .aepx file.' });
  }

  if (!m.composition || typeof m.composition !== 'object') {
    issues.push({ field: 'composition', message: 'Composition descriptor is required.' });
  } else {
    const c = m.composition;
    if (!c.entryCompName || typeof c.entryCompName !== 'string') {
      issues.push({ field: 'composition.entryCompName', message: 'Entry composition name is required.' });
    }
    if (typeof c.width !== 'number' || c.width < 64 || typeof c.height !== 'number' || c.height < 64) {
      issues.push({ field: 'composition.dimensions', message: 'Width and height must be >= 64px.' });
    }
    if (typeof c.fps !== 'number' || c.fps <= 0) {
      issues.push({ field: 'composition.fps', message: 'FPS must be > 0.' });
    }
    if (typeof c.durationSeconds !== 'number' || c.durationSeconds <= 0) {
      issues.push({ field: 'composition.durationSeconds', message: 'durationSeconds must be > 0.' });
    }
    if (c.usesRealKeyframes !== true) {
      issues.push({
        field: 'composition.usesRealKeyframes',
        message: 'Jawhar Scenes must use real editable keyframes (usesRealKeyframes: true).',
      });
    }
    if (!Array.isArray(c.keyframeTracks) || c.keyframeTracks.length === 0) {
      issues.push({
        field: 'composition.keyframeTracks',
        message: 'At least one keyframeTrack descriptor is required.',
      });
    }
    if (!Array.isArray(c.layerGroups) || c.layerGroups.length === 0) {
      issues.push({
        field: 'composition.layerGroups',
        message: 'At least one organized layerGroup descriptor is required.',
      });
    }
  }

  if (!m.slots || typeof m.slots !== 'object') {
    issues.push({ field: 'slots', message: 'Editable slots descriptor is required.' });
  } else {
    const seenIds = new Set<string>();
    const checkUnique = (list: Array<{ id: string }> | undefined, groupName: string) => {
      if (!Array.isArray(list)) {
        issues.push({ field: `slots.${groupName}`, message: `slots.${groupName} must be an array.` });
        return;
      }
      for (const item of list) {
        if (!item.id || seenIds.has(item.id)) {
          issues.push({
            field: `slots.${groupName}`,
            message: `Slot id "${item.id ?? ''}" must be non-empty and unique across all slots.`,
          });
        } else {
          seenIds.add(item.id);
        }
      }
    };

    checkUnique(m.slots.text, 'text');
    checkUnique(m.slots.media, 'media');
    checkUnique(m.slots.colors, 'colors');
    checkUnique(m.slots.effects, 'effects');

    if (Array.isArray(m.slots.colors)) {
      for (const colorSlot of m.slots.colors) {
        if (!HEX_COLOR_RE.test(colorSlot.defaultHex)) {
          issues.push({
            field: `slots.colors.${colorSlot.id}`,
            message: `Invalid hex color "${colorSlot.defaultHex}" (expected #RRGGBB).`,
          });
        }
      }
    }
  }

  if (!m.preview || typeof m.preview !== 'object' || !m.preview.posterRelativePath) {
    issues.push({ field: 'preview.posterRelativePath', message: 'Scene preview posterRelativePath is required.' });
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}
