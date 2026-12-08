/*
 * AL-JAWHAR Scene Inspector (Phase 2 Preparation)
 * Strict ES3 ExtendScript module for inspecting After Effects compositions
 * and verifying Jawhar Scene control & slot structures.
 */

var ALJAWHAR_SCENE = (function () {
    "use strict";

    function classifyLayer(layer) {
        if (layer instanceof TextLayer) {
            return "text";
        }
        if (layer instanceof CameraLayer) {
            return "camera";
        }
        if (layer instanceof LightLayer) {
            return "light";
        }
        if (layer instanceof ShapeLayer) {
            return "shape";
        }
        if (layer.nullLayer === true) {
            return "controller";
        }
        if (layer.adjustmentLayer === true) {
            return "adjustment";
        }
        if (layer instanceof AVLayer) {
            if (layer.source && layer.source instanceof CompItem) {
                return "precomp";
            }
            return "footage";
        }
        return "other";
    }

    function collectEffectControls(layer) {
        var controls = [];
        var fxGroup = layer.property("ADBE Effect Parade");
        var i, fx;
        if (!fxGroup) {
            return controls;
        }
        for (i = 1; i <= fxGroup.numProperties; i += 1) {
            fx = fxGroup.property(i);
            controls.push({
                name: fx.name,
                matchName: fx.matchName,
                enabled: fx.enabled
            });
        }
        return controls;
    }

    function inspectActiveComp() {
        var comp = app.project ? app.project.activeItem : null;
        if (!comp || !(comp instanceof CompItem)) {
            return {
                hasActiveComp: false,
                comp: null
            };
        }

        var layersOut = [];
        var i, lyr;
        var limit = comp.numLayers > 100 ? 100 : comp.numLayers;

        for (i = 1; i <= limit; i += 1) {
            lyr = comp.layer(i);
            layersOut.push({
                index: lyr.index,
                name: lyr.name,
                kind: classifyLayer(lyr),
                enabled: lyr.enabled,
                locked: lyr.locked,
                inPoint: lyr.inPoint,
                outPoint: lyr.outPoint,
                effects: collectEffectControls(lyr)
            });
        }

        return {
            hasActiveComp: true,
            comp: {
                name: comp.name,
                width: comp.width,
                height: comp.height,
                frameRate: comp.frameRate,
                duration: comp.duration,
                numLayers: comp.numLayers,
                truncated: comp.numLayers > 100,
                layers: layersOut
            }
        };
    }

    return {
        inspectActiveComp: inspectActiveComp
    };
}());
