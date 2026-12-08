/**
 * AL-JAWHAR — Jawhar Scenes Architecture Contract (Phase 2 Preparation)
 *
 * Every Jawhar Scene is a native editable After Effects project (.aep / .aepx)
 * paired with a validated `scene.json` manifest describing its entry composition,
 * keyframed animation tracks, organized layer structure, replaceable slots,
 * editable Expression Controls, and preview media.
 */

export type SceneCategory =
  | 'product-showcase'
  | 'luxury-perfume'
  | 'food-restaurant'
  | 'technology'
  | 'cinematic-promo'
  | 'title-openers'
  | 'lower-thirds'
  | 'social-vertical'
  | 'infographics'
  | 'transitions'
  | 'logo-reveals';

export const SCENE_CATEGORIES: ReadonlyArray<{ id: SceneCategory; label: string }> = [
  { id: 'product-showcase', label: 'Product Advertising' },
  { id: 'luxury-perfume', label: 'Luxury & Perfume' },
  { id: 'food-restaurant', label: 'Food & Restaurant' },
  { id: 'technology', label: 'Technology' },
  { id: 'cinematic-promo', label: 'Cinematic Promo' },
  { id: 'title-openers', label: 'Title Openers' },
  { id: 'lower-thirds', label: 'Lower Thirds' },
  { id: 'social-vertical', label: 'Social & Vertical' },
  { id: 'infographics', label: 'Infographics' },
  { id: 'transitions', label: 'Transitions' },
  { id: 'logo-reveals', label: 'Logo Reveals' },
];

export type LayerGroupRole =
  | 'controllers'
  | 'typography'
  | 'media-placeholders'
  | 'graphics-shapes'
  | 'lighting-vfx'
  | 'audio-markers';

export interface SceneLayerGroupSpec {
  id: string;
  label: string;
  role: LayerGroupRole;
  layerPrefix: string;
  lockedByDefault: boolean;
}

export interface KeyframeTrackDescriptor {
  id: string;
  layerPath: string;
  propertyMatchName: string;
  keyframeCount: number;
  easingType: 'bezier' | 'hold' | 'linear' | 'mixed';
  editableTiming: boolean;
}

export interface TextControlSlot {
  id: string;
  label: string;
  layerPath: string;
  defaultValue: string;
  maxCharacters?: number;
  supportsMultiline: boolean;
  fontFamilyHint?: string;
}

export interface MediaControlSlot {
  id: string;
  label: string;
  layerPath: string;
  acceptedTypes: Array<'image' | 'video'>;
  targetWidth: number;
  targetHeight: number;
  fitMode: 'cover' | 'contain' | 'fill';
}

export interface ColorControlSlot {
  id: string;
  label: string;
  controllerLayerPath: string;
  effectMatchName: 'ADBE Color Control';
  propertyName: string;
  defaultHex: string;
}

export interface EffectControlSlot {
  id: string;
  label: string;
  controllerLayerPath: string;
  effectMatchName:
    | 'ADBE Slider Control'
    | 'ADBE Checkbox Control'
    | 'ADBE Angle Control'
    | 'ADBE Point Control';
  propertyName: string;
  min?: number;
  max?: number;
  defaultValue: number | boolean;
}

export interface ScenePreviewDescriptor {
  posterRelativePath: string;
  previewLoopRelativePath?: string;
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
}

export interface JawharSceneManifest {
  schemaVersion: '2.0';
  id: string;
  title: string;
  description?: string;
  category: SceneCategory;
  tags: string[];
  minAeVersion: number;
  aepRelativePath: string;
  composition: {
    entryCompName: string;
    width: number;
    height: number;
    fps: number;
    durationSeconds: number;
    usesRealKeyframes: true;
    keyframeTracks: KeyframeTrackDescriptor[];
    layerGroups: SceneLayerGroupSpec[];
  };
  slots: {
    text: TextControlSlot[];
    media: MediaControlSlot[];
    colors: ColorControlSlot[];
    effects: EffectControlSlot[];
  };
  preview: ScenePreviewDescriptor;
}

export interface SceneSearchQuery {
  text?: string;
  category?: SceneCategory | 'all';
  aspectRatio?: ScenePreviewDescriptor['aspectRatio'] | 'all';
  collectionId?: string;
}

export interface UserSceneCollection {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  sceneIds: string[];
}
