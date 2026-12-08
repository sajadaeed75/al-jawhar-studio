/*
 * AL-JAWHAR Native Background Builder (Milestone 1 — 10 Editable Backgrounds)
 * Strict ES3 compatible.
 */

var ALJAWHAR_BG_BUILDER = (function () {
    "use strict";

    function addBackgroundMasterCtrl(comp, pHex, sHex, aHex, speed, intensity) {
        var ctrl = comp.layers.addNull(comp.duration);
        ctrl.name = "01_BG_CTRL_MASTER";
        ctrl.label = 9; // Sea foam / cyan control tag
        ALJAWHAR_AE.addColorControl(ctrl, "Primary Color", pHex);
        ALJAWHAR_AE.addColorControl(ctrl, "Secondary Color", sHex);
        ALJAWHAR_AE.addColorControl(ctrl, "Accent Color", aHex);
        ALJAWHAR_AE.addSliderControl(ctrl, "Motion Speed", speed);
        ALJAWHAR_AE.addSliderControl(ctrl, "Effect Intensity", intensity);
        return ctrl;
    }

    function createFourColorSolid(comp, name, pHex, sHex, aHex) {
        var solid = comp.layers.addSolid(ALJAWHAR_AE.hexToRgb(pHex), name, comp.width, comp.height, 1, comp.duration);
        var grad = solid.property("ADBE Effect Parade").addProperty("ADBE 4ColorGradient");
        var w = comp.width;
        var h = comp.height;
        var d = comp.duration;

        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0001", "Point 1"], [w * 0.15, h * 0.15]);
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0002", "Color 1"], ALJAWHAR_AE.hexToRgba(pHex, 1));
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0003", "Point 2"], [w * 0.85, h * 0.2]);
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0004", "Color 2"], ALJAWHAR_AE.hexToRgba(aHex, 1));
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0005", "Point 3"], [w * 0.2, h * 0.85]);
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0006", "Color 3"], ALJAWHAR_AE.hexToRgba(sHex, 1));
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0007", "Point 4"], [w * 0.85, h * 0.85]);
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0008", "Color 4"], ALJAWHAR_AE.hexToRgba(pHex, 1));
        ALJAWHAR_AE.setEffectProperty(grad, ["ADBE 4ColorGradient-0009", "Blend"], 78);

        var p2 = ALJAWHAR_AE.getEffectProperty(grad, ["ADBE 4ColorGradient-0003", "Point 2"]);
        if (p2) {
            ALJAWHAR_AE.setKeyframes(
                p2,
                [0, d * 0.5, d],
                [
                    [w * 0.85, h * 0.18],
                    [w * 0.55, h * 0.42],
                    [w * 0.85, h * 0.18]
                ],
                true
            );
        }

        try {
            var noise = solid.property("ADBE Effect Parade").addProperty("ADBE Noise2");
            ALJAWHAR_AE.setEffectProperty(noise, ["ADBE Noise2-0001", "Amount of Noise"], 1.5);
        } catch (e) {}

        return solid;
    }

    function populateBackgroundComp(comp, opts) {
        var id = opts.backgroundId;
        var pHex = opts.primaryHex || "#0B0C10";
        var sHex = opts.secondaryHex || "#19140E";
        var aHex = opts.accentHex || "#D4AF64";
        var speed = typeof opts.speed === "number" ? opts.speed : 1.0;
        var intensity = typeof opts.intensity === "number" ? opts.intensity : 55;
        var w = comp.width;
        var h = comp.height;
        var d = comp.duration;
        var i;

        if (id === "bg-obsidian-gold-horizon") {
            var g1 = createFourColorSolid(comp, "BG_4Color_Horizon", pHex, sHex, aHex);
            g1.property("ADBE Transform Group").property("ADBE Opacity").setValue(100);
        } else if (id === "bg-teal-amber-cinema") {
            var rampSolid = ALJAWHAR_AE.createGradientSolid(comp, "BG_Cinema_Ramp", pHex, sHex, true);
            var rampFx = rampSolid.property("ADBE Effect Parade").property("ADBE Ramp");
            var startPt = ALJAWHAR_AE.getEffectProperty(rampFx, ["ADBE Ramp-0001", "Start of Ramp"]);
            if (startPt) {
                ALJAWHAR_AE.setKeyframes(
                    startPt,
                    [0, d * 0.5, d],
                    [
                        [w * 0.25, h * 0.2],
                        [w * 0.72, h * 0.3],
                        [w * 0.25, h * 0.2]
                    ],
                    true
                );
            }
            var glowOrb = comp.layers.addShape();
            glowOrb.name = "BG_Amber_Highlight_Orb";
            var oGrp = glowOrb.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var oEll = oGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
            oEll.property("ADBE Vector Ellipse Size").setValue([w * 0.5, h * 0.5]);
            var oFill = oGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
            oFill.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(aHex, 1));
            glowOrb.property("ADBE Transform Group").property("ADBE Opacity").setValue(24);
            glowOrb.blendingMode = BlendingMode.SCREEN;
            try {
                var blur = glowOrb.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
                ALJAWHAR_AE.setEffectProperty(blur, ["ADBE Gaussian Blur 2-0001", "Blurriness"], 260);
            } catch (e) {}
            ALJAWHAR_AE.setKeyframes(
                glowOrb.property("ADBE Transform Group").property("ADBE Position"),
                [0, d * 0.5, d],
                [
                    [w * 0.78, h * 0.68],
                    [w * 0.62, h * 0.45],
                    [w * 0.78, h * 0.68]
                ],
                true
            );
        } else if (id === "bg-noir-silk-velvet") {
            ALJAWHAR_AE.createGradientSolid(comp, "BG_Noir_Base", pHex, sHex, true);
            var silk = comp.layers.addSolid([0.1, 0.09, 0.08], "BG_Silk_Noise_Sheen", w, h, 1, d);
            var sFn = silk.property("ADBE Effect Parade").addProperty("ADBE Fractal Noise");
            ALJAWHAR_AE.setEffectProperty(sFn, ["ADBE Fractal Noise-0004", "Contrast"], 160);
            ALJAWHAR_AE.setEffectProperty(sFn, ["ADBE Fractal Noise-0005", "Brightness"], -35);
            var sEvo = ALJAWHAR_AE.getEffectProperty(sFn, ["ADBE Fractal Noise-0023", "Evolution"]);
            if (sEvo) {
                ALJAWHAR_AE.setKeyframes(sEvo, [0, d], [0, 180 * speed], false);
            }
            var tri = silk.property("ADBE Effect Parade").addProperty("ADBE Tritone");
            ALJAWHAR_AE.setEffectProperty(tri, ["ADBE Tritone-0001", "Highlights"], ALJAWHAR_AE.hexToRgba(aHex, 1));
            ALJAWHAR_AE.setEffectProperty(tri, ["ADBE Tritone-0002", "Midtones"], ALJAWHAR_AE.hexToRgba(sHex, 1));
            ALJAWHAR_AE.setEffectProperty(tri, ["ADBE Tritone-0003", "Shadows"], ALJAWHAR_AE.hexToRgba(pHex, 1));
            silk.blendingMode = BlendingMode.SCREEN;
            silk.property("ADBE Transform Group").property("ADBE Opacity").setValue(42);
            ALJAWHAR_AE.addMaskVignette(silk, comp, 300, 0);
        } else if (id === "bg-champagne-grid") {
            ALJAWHAR_AE.createGradientSolid(comp, "BG_Matte_Base", pHex, sHex, true);
            var gridS = comp.layers.addSolid([0, 0, 0], "BG_Champagne_Grid", w, h, 1, d);
            var gr = gridS.property("ADBE Effect Parade").addProperty("ADBE Grid");
            ALJAWHAR_AE.setEffectProperty(gr, ["ADBE Grid-0004", "Width"], 88);
            ALJAWHAR_AE.setEffectProperty(gr, ["ADBE Grid-0005", "Height"], 88);
            ALJAWHAR_AE.setEffectProperty(gr, ["ADBE Grid-0006", "Border"], 1.5);
            ALJAWHAR_AE.setEffectProperty(gr, ["ADBE Grid-0012", "Color"], ALJAWHAR_AE.hexToRgba(aHex, 1));
            gridS.property("ADBE Transform Group").property("ADBE Opacity").setValue(24);
            ALJAWHAR_AE.setKeyframes(
                gridS.property("ADBE Transform Group").property("ADBE Scale"),
                [0, d],
                [
                    [100, 100, 100],
                    [106, 106, 100]
                ],
                false
            );
            ALJAWHAR_AE.addMaskVignette(gridS, comp, 320, 10);
        } else if (id === "bg-liquid-aura-waves") {
            var liq = comp.layers.addSolid([0.1, 0.15, 0.3], "BG_Liquid_Aura", w, h, 1, d);
            var lFn = liq.property("ADBE Effect Parade").addProperty("ADBE Fractal Noise");
            ALJAWHAR_AE.setEffectProperty(lFn, ["ADBE Fractal Noise-0004", "Contrast"], 135);
            ALJAWHAR_AE.setEffectProperty(lFn, ["ADBE Fractal Noise-0005", "Brightness"], -8);
            var lEvo = ALJAWHAR_AE.getEffectProperty(lFn, ["ADBE Fractal Noise-0023", "Evolution"]);
            if (lEvo) {
                ALJAWHAR_AE.setKeyframes(lEvo, [0, d], [0, 320 * speed], false);
            }
            try {
                var lBlur = liq.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
                ALJAWHAR_AE.setEffectProperty(lBlur, ["ADBE Gaussian Blur 2-0001", "Blurriness"], 95);
            } catch (e) {}
            var lTri = liq.property("ADBE Effect Parade").addProperty("ADBE Tritone");
            ALJAWHAR_AE.setEffectProperty(lTri, ["ADBE Tritone-0001", "Highlights"], ALJAWHAR_AE.hexToRgba(aHex, 1));
            ALJAWHAR_AE.setEffectProperty(lTri, ["ADBE Tritone-0002", "Midtones"], ALJAWHAR_AE.hexToRgba(sHex, 1));
            ALJAWHAR_AE.setEffectProperty(lTri, ["ADBE Tritone-0003", "Shadows"], ALJAWHAR_AE.hexToRgba(pHex, 1));
        } else if (id === "bg-volumetric-rim-glow") {
            ALJAWHAR_AE.createGradientSolid(comp, "BG_Studio_Base", pHex, sHex, true);
            for (i = 0; i < 2; i += 1) {
                var orb = comp.layers.addShape();
                orb.name = "BG_Volumetric_Orb_" + (i + 1);
                var og = orb.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
                var oe = og.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
                oe.property("ADBE Vector Ellipse Size").setValue([w * (0.36 + i * 0.14), w * (0.36 + i * 0.14)]);
                var of = og.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
                of.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(aHex, 1));
                orb.property("ADBE Transform Group").property("ADBE Opacity").setValue(22 - i * 6);
                orb.blendingMode = BlendingMode.SCREEN;
                try {
                    var ob = orb.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
                    ALJAWHAR_AE.setEffectProperty(ob, ["ADBE Gaussian Blur 2-0001", "Blurriness"], 220);
                } catch (e) {}
                ALJAWHAR_AE.setKeyframes(
                    orb.property("ADBE Transform Group").property("ADBE Position"),
                    [0, d * 0.5, d],
                    [
                        [w * (0.3 + i * 0.4), h * (0.35 + i * 0.25)],
                        [w * (0.55 - i * 0.2), h * (0.55 - i * 0.15)],
                        [w * (0.3 + i * 0.4), h * (0.35 + i * 0.25)]
                    ],
                    true
                );
            }
        } else if (id === "bg-ambient-gold-dust") {
            ALJAWHAR_AE.createGradientSolid(comp, "BG_Dust_Base", pHex, sHex, true);
            // Native bokeh dust layers (zero third-party plugins)
            var moteCoords = [
                [0.18, 0.72, 18], [0.32, 0.28, 12], [0.48, 0.64, 24],
                [0.64, 0.36, 14], [0.78, 0.78, 22], [0.85, 0.24, 10],
                [0.24, 0.48, 16], [0.56, 0.18, 14]
            ];
            for (i = 0; i < moteCoords.length; i += 1) {
                var mc = moteCoords[i];
                var mote = comp.layers.addShape();
                mote.name = "BG_Dust_Mote_" + (i + 1);
                var mg = mote.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
                var me = mg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
                me.property("ADBE Vector Ellipse Size").setValue([mc[2], mc[2]]);
                var mf = mg.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
                mf.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(aHex, 1));
                mote.blendingMode = BlendingMode.SCREEN;
                try {
                    var mb = mote.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
                    ALJAWHAR_AE.setEffectProperty(mb, ["ADBE Gaussian Blur 2-0001", "Blurriness"], mc[2] * 0.8);
                } catch (e) {}
                ALJAWHAR_AE.setKeyframes(
                    mote.property("ADBE Transform Group").property("ADBE Position"),
                    [0, d],
                    [
                        [w * mc[0], h * mc[1]],
                        [w * (mc[0] + (i % 2 === 0 ? 0.05 : -0.04)), h * (mc[1] - 0.16 * speed)]
                    ],
                    false
                );
                ALJAWHAR_AE.setKeyframes(
                    mote.property("ADBE Transform Group").property("ADBE Opacity"),
                    [0, d * 0.5, d],
                    [20, 75, 20],
                    true
                );
            }
        } else if (id === "bg-atelier-smoke") {
            ALJAWHAR_AE.createGradientSolid(comp, "BG_Smoke_Base", pHex, sHex, true);
            var smoke = comp.layers.addSolid([0.1, 0.1, 0.1], "BG_Atelier_Smoke", w, h, 1, d);
            var smFn = smoke.property("ADBE Effect Parade").addProperty("ADBE Fractal Noise");
            ALJAWHAR_AE.setEffectProperty(smFn, ["ADBE Fractal Noise-0004", "Contrast"], 165);
            ALJAWHAR_AE.setEffectProperty(smFn, ["ADBE Fractal Noise-0005", "Brightness"], -25);
            var smOff = ALJAWHAR_AE.getEffectProperty(smFn, ["ADBE Fractal Noise-0013", "Offset Turbulence"]);
            if (smOff) {
                ALJAWHAR_AE.setKeyframes(
                    smOff,
                    [0, d],
                    [
                        [w * 0.5, h * 0.5],
                        [w * 0.55, h * 0.15]
                    ],
                    false
                );
            }
            var smEvo = ALJAWHAR_AE.getEffectProperty(smFn, ["ADBE Fractal Noise-0023", "Evolution"]);
            if (smEvo) {
                ALJAWHAR_AE.setKeyframes(smEvo, [0, d], [0, 220 * speed], false);
            }
            var smTri = smoke.property("ADBE Effect Parade").addProperty("ADBE Tritone");
            ALJAWHAR_AE.setEffectProperty(smTri, ["ADBE Tritone-0001", "Highlights"], ALJAWHAR_AE.hexToRgba(aHex, 1));
            ALJAWHAR_AE.setEffectProperty(smTri, ["ADBE Tritone-0002", "Midtones"], ALJAWHAR_AE.hexToRgba(sHex, 1));
            ALJAWHAR_AE.setEffectProperty(smTri, ["ADBE Tritone-0003", "Shadows"], ALJAWHAR_AE.hexToRgba(pHex, 1));
            smoke.blendingMode = BlendingMode.SCREEN;
            smoke.property("ADBE Transform Group").property("ADBE Opacity").setValue(52);
            ALJAWHAR_AE.addMaskVignette(smoke, comp, 280, 0);
        } else if (id === "bg-kinetic-concentric-rings") {
            ALJAWHAR_AE.createGradientSolid(comp, "BG_Geo_Base", pHex, sHex, true);
            for (i = 0; i < 4; i += 1) {
                var rLyr = comp.layers.addShape();
                rLyr.name = "BG_Concentric_Ring_" + (i + 1);
                var rg = rLyr.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
                var re = rg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
                var sz = h * (0.28 + i * 0.19);
                re.property("ADBE Vector Ellipse Size").setValue([sz, sz]);
                var rs = rg.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
                rs.property("ADBE Vector Stroke Color").setValue(ALJAWHAR_AE.hexToRgba(aHex, 1));
                rs.property("ADBE Vector Stroke Width").setValue(2 + (i === 0 ? 1 : 0));
                var rt = rg.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Trim");
                rt.property("ADBE Vector Trim End").setValue(62 + i * 7);
                rLyr.property("ADBE Transform Group").property("ADBE Opacity").setValue(45 - i * 8);
                ALJAWHAR_AE.setKeyframes(
                    rLyr.property("ADBE Transform Group").property("ADBE Rotate Z"),
                    [0, d],
                    [i * 45, i * 45 + (i % 2 === 0 ? 120 : -120) * speed],
                    false
                );
            }
        } else if (id === "bg-cyber-data-horizon") {
            createFourColorSolid(comp, "BG_Cyber_Wash", pHex, sHex, aHex);
            var cyGrid = comp.layers.addSolid([0, 0, 0], "BG_Cyber_Grid", w, h, 1, d);
            var cg = cyGrid.property("ADBE Effect Parade").addProperty("ADBE Grid");
            ALJAWHAR_AE.setEffectProperty(cg, ["ADBE Grid-0004", "Width"], 72);
            ALJAWHAR_AE.setEffectProperty(cg, ["ADBE Grid-0005", "Height"], 72);
            ALJAWHAR_AE.setEffectProperty(cg, ["ADBE Grid-0006", "Border"], 1.5);
            ALJAWHAR_AE.setEffectProperty(cg, ["ADBE Grid-0012", "Color"], ALJAWHAR_AE.hexToRgba(aHex, 1));
            cyGrid.property("ADBE Transform Group").property("ADBE Opacity").setValue(28);
            ALJAWHAR_AE.addMaskVignette(cyGrid, comp, 280, 0);

            var scan = comp.layers.addShape();
            scan.name = "BG_Cyber_Scanline";
            var sg = scan.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var sr = sg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
            sr.property("ADBE Vector Rect Size").setValue([w, 4]);
            var sf = sg.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
            sf.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(aHex, 1));
            scan.property("ADBE Transform Group").property("ADBE Opacity").setValue(65);
            try {
                var sglow = scan.property("ADBE Effect Parade").addProperty("ADBE Glo2");
                ALJAWHAR_AE.setEffectProperty(sglow, ["ADBE Glo2-0003", "Glow Radius"], 48);
                ALJAWHAR_AE.setEffectProperty(sglow, ["ADBE Glo2-0004", "Glow Intensity"], 1.4);
            } catch (e) {}
            ALJAWHAR_AE.setKeyframes(
                scan.property("ADBE Transform Group").property("ADBE Position"),
                [0, d],
                [
                    [w * 0.5, 0],
                    [w * 0.5, h]
                ],
                false
            );
        } else {
            throw new Error("Unsupported Background ID: " + id);
        }

        addBackgroundMasterCtrl(comp, pHex, sHex, aHex, speed, intensity);
    }

    function buildBackground(payload) {
        var proj = ALJAWHAR_AE.ensureProject();
        var bgId = payload.backgroundId || "bg-obsidian-gold-horizon";
        var insertIntoActive = Boolean(payload.insertIntoActiveComp);
        var width = payload.width || 1920;
        var height = payload.height || 1080;
        var fps = payload.fps || 30;
        var duration = payload.durationSeconds || 10;

        var activeComp = proj.activeItem;
        if (insertIntoActive && activeComp && activeComp instanceof CompItem) {
            width = activeComp.width;
            height = activeComp.height;
            fps = activeComp.frameRate;
            duration = activeComp.duration;
        }

        var rootFolder = ALJAWHAR_AE.ensureFolder("AL-JAWHAR");
        var bgFolder = ALJAWHAR_AE.ensureFolder("Backgrounds", rootFolder);

        app.beginUndoGroup("AL-JAWHAR: Create Background (" + bgId + ")");
        try {
            var baseName = payload.compName || ("AJ_BG_" + bgId.replace("bg-", ""));
            var bgComp = proj.items.addComp(ALJAWHAR_AE.uniqueCompName(baseName), width, height, 1, duration, fps);
            bgComp.parentFolder = bgFolder;

            populateBackgroundComp(bgComp, payload);

            var placedIntoActive = false;
            if (insertIntoActive && activeComp && activeComp instanceof CompItem) {
                var preLayer = activeComp.layers.add(bgComp);
                preLayer.name = bgComp.name;
                preLayer.moveToEnd();
                placedIntoActive = true;
            } else {
                try {
                    bgComp.openInViewer();
                } catch (viewerErr) {}
            }

            return {
                compName: bgComp.name,
                backgroundId: bgId,
                placedIntoActiveComp: placedIntoActive,
                targetCompName: placedIntoActive ? activeComp.name : bgComp.name,
                width: bgComp.width,
                height: bgComp.height,
                duration: bgComp.duration,
                numLayers: bgComp.numLayers,
                totalKeyframes: ALJAWHAR_AE.countCompKeyframes(bgComp)
            };
        } finally {
            app.endUndoGroup();
        }
    }

    return {
        buildBackground: buildBackground
    };
}());
