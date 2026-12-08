/*
 * AL-JAWHAR Native Scene Builder (Milestone 1 — 5 Original Editable Scenes)
 * Strict ES3 compatible.
 */

var ALJAWHAR_SCENE_BUILDER = (function () {
    "use strict";

    function createMasterControlLayer(comp, accentHex, bgPrimaryHex, bgSecondaryHex, glowAmount) {
        var ctrl = comp.layers.addNull(comp.duration);
        ctrl.name = "01_CTRL_MASTER";
        ctrl.label = 11; // Orange highlight in AE timeline
        ALJAWHAR_AE.addColorControl(ctrl, "Accent Color", accentHex);
        ALJAWHAR_AE.addColorControl(ctrl, "Background Primary", bgPrimaryHex);
        ALJAWHAR_AE.addColorControl(ctrl, "Background Secondary", bgSecondaryHex);
        ALJAWHAR_AE.addSliderControl(ctrl, "Glow Intensity", glowAmount);
        return ctrl;
    }

    function bindShapeColorToMaster(strokeOrFillProp) {
        try {
            strokeOrFillProp.expression =
                'var c = thisComp.layer("01_CTRL_MASTER").effect("Accent Color")("Color"); [c[0], c[1], c[2], 1];';
        } catch (e) {
            // Keep static fallback if expression blocked
        }
    }

    function bindGlowToMaster(glowEffect, multiplier) {
        var mult = typeof multiplier === "number" ? multiplier : 1;
        var radProp = ALJAWHAR_AE.getEffectProperty(glowEffect, ["ADBE Glo2-0003", "Glow Radius"]);
        if (radProp) {
            try {
                radProp.expression =
                    'Math.max(0, thisComp.layer("01_CTRL_MASTER").effect("Glow Intensity")("Slider") * ' + mult + ");";
            } catch (e) {}
        }
    }

    function addAccentGlow(layer, radiusVal, intensityVal) {
        try {
            var glow = layer.property("ADBE Effect Parade").addProperty("ADBE Glo2");
            ALJAWHAR_AE.setEffectProperty(glow, ["ADBE Glo2-0002", "Glow Threshold"], 45);
            ALJAWHAR_AE.setEffectProperty(glow, ["ADBE Glo2-0003", "Glow Radius"], radiusVal);
            ALJAWHAR_AE.setEffectProperty(glow, ["ADBE Glo2-0004", "Glow Intensity"], intensityVal);
            bindGlowToMaster(glow, 1);
            return glow;
        } catch (e) {
            return null;
        }
    }

    function addBaseTextAnimations(layer, comp, startTime, targetPos, slideOffsetY) {
        var xf = layer.property("ADBE Transform Group");
        var pos = xf.property("ADBE Position");
        var op = xf.property("ADBE Opacity");
        var offY = typeof slideOffsetY === "number" ? slideOffsetY : 48;

        ALJAWHAR_AE.setKeyframes(
            pos,
            [startTime, startTime + 0.85],
            [
                [targetPos[0], targetPos[1] + offY],
                targetPos
            ],
            true
        );
        ALJAWHAR_AE.setKeyframes(op, [startTime, startTime + 0.55], [0, 100], true);
    }

    function buildProductShowcase(comp, opts, mediaFolder) {
        var w = comp.width;
        var h = comp.height;
        var d = comp.duration;
        var accent = opts.accentHex || "#D4AF64";
        var bg1 = opts.bgPrimaryHex || "#181C26";
        var bg2 = opts.bgSecondaryHex || "#07080B";

        // 05: Studio Radial Gradient
        var bg = ALJAWHAR_AE.createGradientSolid(comp, "05_BG_STUDIO_GRADIENT", bg1, bg2, true);
        var ramp = bg.property("ADBE Effect Parade").property("ADBE Ramp");
        try {
            ALJAWHAR_AE.getEffectProperty(ramp, ["ADBE Ramp-0002", "Start Color"]).expression =
                'thisComp.layer("01_CTRL_MASTER").effect("Background Primary")("Color")';
            ALJAWHAR_AE.getEffectProperty(ramp, ["ADBE Ramp-0004", "End Color"]).expression =
                'thisComp.layer("01_CTRL_MASTER").effect("Background Secondary")("Color")';
        } catch (e) {}

        // 04: Pedestal Ring Shape (Trim Paths + Glow)
        var ring = comp.layers.addShape();
        ring.name = "04_SHAPE_PEDESTAL_RING";
        var rGrp = ring.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var ell = rGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
        ell.property("ADBE Vector Ellipse Size").setValue([w * 0.42, w * 0.42]);
        var rStroke = rGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
        rStroke.property("ADBE Vector Stroke Color").setValue(ALJAWHAR_AE.hexToRgba(accent, 1));
        rStroke.property("ADBE Vector Stroke Width").setValue(4);
        bindShapeColorToMaster(rStroke.property("ADBE Vector Stroke Color"));
        var trim = rGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Trim");
        ALJAWHAR_AE.setKeyframes(trim.property("ADBE Vector Trim End"), [0.15, 1.35], [0, 100], true);
        ring.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.68, h * 0.52]);
        ALJAWHAR_AE.setKeyframes(
            ring.property("ADBE Transform Group").property("ADBE Scale"),
            [0.15, 1.4],
            [
                [78, 78, 100],
                [100, 100, 100]
            ],
            true
        );
        addAccentGlow(ring, opts.glowAmount || 45, 0.8);

        // 04: Accent Bar
        var bar = comp.layers.addShape();
        bar.name = "04_SHAPE_ACCENT_BAR";
        var bGrp = bar.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var bRect = bGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        bRect.property("ADBE Vector Rect Size").setValue([w * 0.09, 5]);
        var bFill = bGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        bFill.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(accent, 1));
        bindShapeColorToMaster(bFill.property("ADBE Vector Fill Color"));
        bar.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.145, h * 0.34]);
        ALJAWHAR_AE.setKeyframes(
            bar.property("ADBE Transform Group").property("ADBE Scale"),
            [0.2, 0.9],
            [
                [0, 100, 100],
                [100, 100, 100]
            ],
            true
        );

        // 03: Product Hero Precomp
        var mediaComp = ALJAWHAR_AE.createMediaPlaceholderPrecomp(
            "AJ_MEDIA_Product_Hero",
            960,
            960,
            comp.frameRate,
            d,
            accent,
            "PRODUCT HERO",
            opts.mediaFilePath,
            mediaFolder
        );
        var heroLayer = comp.layers.add(mediaComp);
        heroLayer.name = "03_MEDIA_PRODUCT_HERO";
        var heroScale = Math.round((h * 0.62) / 960 * 100);
        ALJAWHAR_AE.setKeyframes(
            heroLayer.property("ADBE Transform Group").property("ADBE Position"),
            [0.25, 1.3, d * 0.6, d],
            [
                [w * 0.68, h * 0.62],
                [w * 0.68, h * 0.50],
                [w * 0.68, h * 0.48],
                [w * 0.68, h * 0.51]
            ],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            heroLayer.property("ADBE Transform Group").property("ADBE Scale"),
            [0.25, 1.3],
            [
                [heroScale * 0.78, heroScale * 0.78, 100],
                [heroScale, heroScale, 100]
            ],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            heroLayer.property("ADBE Transform Group").property("ADBE Opacity"),
            [0.25, 0.8],
            [0, 100],
            true
        );

        // 02: Text Layers
        var badgeLyr = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_BRAND_TAG",
            opts.badgeText || "SERIES 01 / FLAGSHIP EDITION",
            Math.round(h * 0.024),
            accent,
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.1, h * 0.30],
            false
        );
        addBaseTextAnimations(badgeLyr, comp, 0.3, [w * 0.1, h * 0.30], 26);

        var titleLyr = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_PRODUCT_TITLE",
            opts.headlineText || "CHRONO APEX",
            Math.round(h * 0.075),
            "#F3F4F8",
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.1, h * 0.48],
            false
        );
        addBaseTextAnimations(titleLyr, comp, 0.45, [w * 0.1, h * 0.48], 56);

        var ctaLyr = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_CTA_BADGE",
            opts.ctaText || "AVAILABLE NOW",
            Math.round(h * 0.028),
            accent,
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.1, h * 0.62],
            false
        );
        addBaseTextAnimations(ctaLyr, comp, 0.75, [w * 0.1, h * 0.62], 32);

        // 01: Master Controller on top
        createMasterControlLayer(comp, accent, bg1, bg2, opts.glowAmount || 45);
    }

    function buildLuxuryPerfume(comp, opts, mediaFolder) {
        var w = comp.width;
        var h = comp.height;
        var d = comp.duration;
        var accent = opts.accentHex || "#E0BE78";
        var bg1 = opts.bgPrimaryHex || "#17120D";
        var bg2 = opts.bgSecondaryHex || "#050507";

        // 05: Velvet BG + Silk Mist
        ALJAWHAR_AE.createGradientSolid(comp, "05_BG_NOIR_VELVET", bg1, bg2, true);

        var mist = comp.layers.addSolid([0.1, 0.08, 0.05], "05_FX_SILK_MIST", w, h, 1, d);
        var fn = mist.property("ADBE Effect Parade").addProperty("ADBE Fractal Noise");
        ALJAWHAR_AE.setEffectProperty(fn, ["ADBE Fractal Noise-0004", "Contrast"], 145);
        ALJAWHAR_AE.setEffectProperty(fn, ["ADBE Fractal Noise-0005", "Brightness"], -32);
        var evo = ALJAWHAR_AE.getEffectProperty(fn, ["ADBE Fractal Noise-0023", "Evolution"]);
        if (evo) {
            ALJAWHAR_AE.setKeyframes(evo, [0, d], [0, 140], false);
        }
        mist.blendingMode = BlendingMode.SCREEN;
        mist.property("ADBE Transform Group").property("ADBE Opacity").setValue(32);
        ALJAWHAR_AE.addMaskVignette(mist, comp, 280, 20);

        // 04: Hairline Gold Frame
        var frame = comp.layers.addShape();
        frame.name = "04_SHAPE_GOLD_FRAME";
        var fGrp = frame.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var fRect = fGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        fRect.property("ADBE Vector Rect Size").setValue([w * 0.86, h * 0.80]);
        var fStroke = fGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
        fStroke.property("ADBE Vector Stroke Color").setValue(ALJAWHAR_AE.hexToRgba(accent, 1));
        fStroke.property("ADBE Vector Stroke Width").setValue(2);
        bindShapeColorToMaster(fStroke.property("ADBE Vector Stroke Color"));
        var fTrim = fGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Trim");
        ALJAWHAR_AE.setKeyframes(fTrim.property("ADBE Vector Trim End"), [0.2, 2.1], [0, 100], true);
        addAccentGlow(frame, opts.glowAmount || 55, 0.65);

        // 03: Bottle Media Precomp
        var mediaComp = ALJAWHAR_AE.createMediaPlaceholderPrecomp(
            "AJ_MEDIA_Bottle_Hero",
            900,
            1000,
            comp.frameRate,
            d,
            accent,
            "PERFUME BOTTLE",
            opts.mediaFilePath,
            mediaFolder
        );
        var bottle = comp.layers.add(mediaComp);
        bottle.name = "03_MEDIA_BOTTLE_HERO";
        var baseScale = Math.round((h * 0.56) / 1000 * 100);
        bottle.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.5, h * 0.45]);
        ALJAWHAR_AE.setKeyframes(
            bottle.property("ADBE Transform Group").property("ADBE Scale"),
            [0, d],
            [
                [baseScale * 0.92, baseScale * 0.92, 100],
                [baseScale * 1.05, baseScale * 1.05, 100]
            ],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            bottle.property("ADBE Transform Group").property("ADBE Opacity"),
            [0.3, 1.3],
            [0, 100],
            true
        );

        // 02: Luxury Typography
        var maison = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_MAISON",
            opts.badgeText || "MAISON AL-JAWHAR",
            Math.round(h * 0.022),
            accent,
            ParagraphJustification.CENTER_JUSTIFY,
            [w * 0.5, h * 0.17],
            true
        );
        addBaseTextAnimations(maison, comp, 0.5, [w * 0.5, h * 0.17], 20);

        var frag = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_FRAGRANCE",
            opts.headlineText || "L'ELIXIR D'OR",
            Math.round(h * 0.068),
            "#F5EFE2",
            ParagraphJustification.CENTER_JUSTIFY,
            [w * 0.5, h * 0.77],
            true
        );
        addBaseTextAnimations(frag, comp, 0.9, [w * 0.5, h * 0.77], 36);

        var note = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_NOTE",
            opts.ctaText || "EAU DE PARFUM · EXTRAIT",
            Math.round(h * 0.021),
            accent,
            ParagraphJustification.CENTER_JUSTIFY,
            [w * 0.5, h * 0.85],
            true
        );
        addBaseTextAnimations(note, comp, 1.25, [w * 0.5, h * 0.85], 18);

        createMasterControlLayer(comp, accent, bg1, bg2, opts.glowAmount || 55);
    }

    function buildFoodBistro(comp, opts, mediaFolder) {
        var w = comp.width;
        var h = comp.height;
        var d = comp.duration;
        var accent = opts.accentHex || "#E89B3C";
        var bg1 = opts.bgPrimaryHex || "#231914";
        var bg2 = opts.bgSecondaryHex || "#0C0A09";

        ALJAWHAR_AE.createGradientSolid(comp, "05_BG_WARM_SLATE", bg1, bg2, true);

        // 04: Diagonal Accent Stripe
        var stripe = comp.layers.addShape();
        stripe.name = "04_SHAPE_DIAGONAL_STRIPE";
        var sGrp = stripe.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var sRect = sGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        sRect.property("ADBE Vector Rect Size").setValue([w * 0.52, h * 1.4]);
        var sFill = sGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        sFill.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(accent, 1));
        bindShapeColorToMaster(sFill.property("ADBE Vector Fill Color"));
        stripe.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-12);
        stripe.property("ADBE Transform Group").property("ADBE Opacity").setValue(18);
        ALJAWHAR_AE.setKeyframes(
            stripe.property("ADBE Transform Group").property("ADBE Position"),
            [0, 0.9],
            [
                [w * 1.25, h * 0.5],
                [w * 0.82, h * 0.5]
            ],
            true
        );

        // 03: Dish Precomp with circular mask & smooth rotation
        var mediaComp = ALJAWHAR_AE.createMediaPlaceholderPrecomp(
            "AJ_MEDIA_Dish_Plate",
            920,
            920,
            comp.frameRate,
            d,
            accent,
            "DISH PHOTO / VIDEO",
            opts.mediaFilePath,
            mediaFolder
        );
        var dish = comp.layers.add(mediaComp);
        dish.name = "03_MEDIA_DISH_PLATE";
        var dishScale = Math.round((h * 0.68) / 920 * 100);
        dish.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.70, h * 0.5]);
        ALJAWHAR_AE.setKeyframes(
            dish.property("ADBE Transform Group").property("ADBE Scale"),
            [0.15, 0.95],
            [
                [dishScale * 0.65, dishScale * 0.65, 100],
                [dishScale, dishScale, 100]
            ],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            dish.property("ADBE Transform Group").property("ADBE Rotate Z"),
            [0.15, d],
            [-14, 8],
            true
        );

        // 04: Badge Pill behind price
        var pill = comp.layers.addShape();
        pill.name = "04_SHAPE_PRICE_PILL";
        var pGrp = pill.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var pRect = pGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        pRect.property("ADBE Vector Rect Size").setValue([w * 0.22, h * 0.08]);
        pRect.property("ADBE Vector Rect Roundness").setValue(45);
        var pFill = pGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        pFill.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(accent, 1));
        bindShapeColorToMaster(pFill.property("ADBE Vector Fill Color"));
        pill.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.21, h * 0.66]);
        ALJAWHAR_AE.setKeyframes(
            pill.property("ADBE Transform Group").property("ADBE Scale"),
            [0.55, 1.0, 1.2],
            [
                [0, 0, 100],
                [106, 106, 100],
                [100, 100, 100]
            ],
            true
        );

        // 02: Copy
        var kitchen = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_KITCHEN_BADGE",
            opts.badgeText || "CHEF'S SIGNATURE",
            Math.round(h * 0.025),
            accent,
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.1, h * 0.30],
            false
        );
        addBaseTextAnimations(kitchen, comp, 0.2, [w * 0.1, h * 0.30], 24);

        var dishName = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_DISH_NAME",
            opts.headlineText || "SMOKED BRISKET",
            Math.round(h * 0.072),
            "#FBF5EB",
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.1, h * 0.47],
            false
        );
        addBaseTextAnimations(dishName, comp, 0.35, [w * 0.1, h * 0.47], 48);

        var price = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_PRICE_TAG",
            opts.ctaText || "$24 · ORDER NOW",
            Math.round(h * 0.03),
            "#120E0B",
            ParagraphJustification.CENTER_JUSTIFY,
            [w * 0.21, h * 0.66],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            price.property("ADBE Transform Group").property("ADBE Scale"),
            [0.6, 1.05, 1.25],
            [
                [0, 0, 100],
                [105, 105, 100],
                [100, 100, 100]
            ],
            true
        );

        createMasterControlLayer(comp, accent, bg1, bg2, opts.glowAmount || 35);
    }

    function buildTechLaunch(comp, opts, mediaFolder) {
        var w = comp.width;
        var h = comp.height;
        var d = comp.duration;
        var accent = opts.accentHex || "#38BDF8";
        var bg1 = opts.bgPrimaryHex || "#0E172A";
        var bg2 = opts.bgSecondaryHex || "#04060C";

        ALJAWHAR_AE.createGradientSolid(comp, "05_BG_DEEP_MATRIX", bg1, bg2, true);

        // 04: Tech Grid Solid
        var gridLayer = comp.layers.addSolid([0, 0, 0], "04_SHAPE_TECH_GRID", w, h, 1, d);
        var gridFx = gridLayer.property("ADBE Effect Parade").addProperty("ADBE Grid");
        ALJAWHAR_AE.setEffectProperty(gridFx, ["ADBE Grid-0004", "Width"], 64);
        ALJAWHAR_AE.setEffectProperty(gridFx, ["ADBE Grid-0005", "Height"], 64);
        ALJAWHAR_AE.setEffectProperty(gridFx, ["ADBE Grid-0006", "Border"], 1.5);
        ALJAWHAR_AE.setEffectProperty(gridFx, ["ADBE Grid-0012", "Color"], ALJAWHAR_AE.hexToRgba(accent, 1));
        gridLayer.property("ADBE Transform Group").property("ADBE Opacity").setValue(22);
        ALJAWHAR_AE.addMaskVignette(gridLayer, comp, 260, 0);

        // 04: Rotating HUD Reticle
        var reticle = comp.layers.addShape();
        reticle.name = "04_SHAPE_HUD_RETICLE";
        var rGrp = reticle.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var rEll = rGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
        rEll.property("ADBE Vector Ellipse Size").setValue([h * 0.72, h * 0.72]);
        var rStroke = rGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
        rStroke.property("ADBE Vector Stroke Color").setValue(ALJAWHAR_AE.hexToRgba(accent, 1));
        rStroke.property("ADBE Vector Stroke Width").setValue(3);
        bindShapeColorToMaster(rStroke.property("ADBE Vector Stroke Color"));
        var rTrim = rGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Trim");
        rTrim.property("ADBE Vector Trim End").setValue(68);
        reticle.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.66, h * 0.5]);
        ALJAWHAR_AE.setKeyframes(
            reticle.property("ADBE Transform Group").property("ADBE Rotate Z"),
            [0, d],
            [0, 180],
            false
        );
        addAccentGlow(reticle, opts.glowAmount || 65, 0.9);

        // 03: Device Display Precomp
        var mediaComp = ALJAWHAR_AE.createMediaPlaceholderPrecomp(
            "AJ_MEDIA_Device_Screen",
            1120,
            700,
            comp.frameRate,
            d,
            accent,
            "UI / HARDWARE DEMO",
            opts.mediaFilePath,
            mediaFolder
        );
        var device = comp.layers.add(mediaComp);
        device.name = "03_MEDIA_DEVICE_DISPLAY";
        var devScale = Math.round((w * 0.44) / 1120 * 100);
        device.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.66, h * 0.5]);
        ALJAWHAR_AE.setKeyframes(
            device.property("ADBE Transform Group").property("ADBE Scale"),
            [0.2, 0.95, d],
            [
                [devScale * 0.84, devScale * 0.84, 100],
                [devScale, devScale, 100],
                [devScale * 1.03, devScale * 1.03, 100]
            ],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            device.property("ADBE Transform Group").property("ADBE Opacity"),
            [0.2, 0.7],
            [0, 100],
            true
        );

        // 02: Tech Typography
        var overline = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_SPEC_OVERLINE",
            opts.badgeText || "ARCHITECTURE // GEN 4.0",
            Math.round(h * 0.022),
            accent,
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.08, h * 0.34],
            false
        );
        addBaseTextAnimations(overline, comp, 0.25, [w * 0.08, h * 0.34], 20);

        var headline = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_TECH_HEADLINE",
            opts.headlineText || "QUANTUM ENGINE",
            Math.round(h * 0.068),
            "#F0F7FF",
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.08, h * 0.49],
            false
        );
        addBaseTextAnimations(headline, comp, 0.4, [w * 0.08, h * 0.49], 40);

        var metric = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_METRIC_ROW",
            opts.ctaText || "120 FPS · ZERO LATENCY · PRO",
            Math.round(h * 0.024),
            accent,
            ParagraphJustification.LEFT_JUSTIFY,
            [w * 0.08, h * 0.61],
            false
        );
        addBaseTextAnimations(metric, comp, 0.65, [w * 0.08, h * 0.61], 22);

        createMasterControlLayer(comp, accent, bg1, bg2, opts.glowAmount || 65);
    }

    function buildCinematicPromo(comp, opts, mediaFolder) {
        var w = comp.width;
        var h = comp.height;
        var d = comp.duration;
        var accent = opts.accentHex || "#E5A952";
        var bg1 = opts.bgPrimaryHex || "#0D212D";
        var bg2 = opts.bgSecondaryHex || "#040608";

        ALJAWHAR_AE.createGradientSolid(comp, "05_BG_TEAL_AMBER_GRADE", bg1, bg2, true);

        // 03: Cinema Plate Precomp
        var mediaComp = ALJAWHAR_AE.createMediaPlaceholderPrecomp(
            "AJ_MEDIA_Cinema_Plate",
            w,
            h,
            comp.frameRate,
            d,
            accent,
            "CINEMA FOOTAGE PLATE",
            opts.mediaFilePath,
            mediaFolder
        );
        var plate = comp.layers.add(mediaComp);
        plate.name = "03_MEDIA_CINEMA_PLATE";
        plate.property("ADBE Transform Group").property("ADBE Opacity").setValue(45);
        ALJAWHAR_AE.setKeyframes(
            plate.property("ADBE Transform Group").property("ADBE Scale"),
            [0, d],
            [
                [100, 100, 100],
                [108, 108, 100]
            ],
            false
        );

        // 04: Anamorphic Amber Light Streak
        var streak = comp.layers.addShape();
        streak.name = "04_FX_ANAMORPHIC_STREAK";
        var stGrp = streak.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var stRect = stGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        stRect.property("ADBE Vector Rect Size").setValue([w * 0.9, 6]);
        var stFill = stGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        stFill.property("ADBE Vector Fill Color").setValue(ALJAWHAR_AE.hexToRgba(accent, 1));
        bindShapeColorToMaster(stFill.property("ADBE Vector Fill Color"));
        streak.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.5, h * 0.52]);
        ALJAWHAR_AE.setKeyframes(
            streak.property("ADBE Transform Group").property("ADBE Scale"),
            [0.2, 1.8, d],
            [
                [0, 100, 100],
                [100, 100, 100],
                [115, 80, 100]
            ],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            streak.property("ADBE Transform Group").property("ADBE Opacity"),
            [0.2, 1.4, d],
            [0, 75, 35],
            true
        );
        addAccentGlow(streak, opts.glowAmount || 70, 1.4);

        // 02: Theatrical Titles
        var credit = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_STUDIO_CREDIT",
            opts.badgeText || "AN AL-JAWHAR ORIGINAL PRODUCTION",
            Math.round(h * 0.022),
            accent,
            ParagraphJustification.CENTER_JUSTIFY,
            [w * 0.5, h * 0.36],
            true
        );
        addBaseTextAnimations(credit, comp, 0.5, [w * 0.5, h * 0.36], 18);

        var title = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_MAIN_TITLE",
            opts.headlineText || "THE GOLDEN HORIZON",
            Math.round(h * 0.078),
            "#F7F4EC",
            ParagraphJustification.CENTER_JUSTIFY,
            [w * 0.5, h * 0.5],
            true
        );
        ALJAWHAR_AE.setKeyframes(
            title.property("ADBE Transform Group").property("ADBE Scale"),
            [0.7, d],
            [
                [95, 95, 100],
                [105, 105, 100]
            ],
            false
        );
        ALJAWHAR_AE.setKeyframes(
            title.property("ADBE Transform Group").property("ADBE Opacity"),
            [0.7, 1.8],
            [0, 100],
            true
        );

        var release = ALJAWHAR_AE.addTextLayer(
            comp,
            "02_TEXT_RELEASE_DATE",
            opts.ctaText || "PREMIERING WORLDWIDE · 2026",
            Math.round(h * 0.024),
            accent,
            ParagraphJustification.CENTER_JUSTIFY,
            [w * 0.5, h * 0.65],
            true
        );
        addBaseTextAnimations(release, comp, 1.2, [w * 0.5, h * 0.65], 16);

        // 04: 2.39:1 Letterbox Bars (Top & Bottom)
        var bars = comp.layers.addShape();
        bars.name = "04_SHAPE_LETTERBOX_BARS";
        var barHeight = Math.round(h * 0.115);
        var topGrp = bars.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        topGrp.name = "Top Bar";
        var topRect = topGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        topRect.property("ADBE Vector Rect Size").setValue([w, barHeight]);
        topRect.property("ADBE Vector Rect Position").setValue([0, -h * 0.5 + barHeight * 0.5]);
        var topFill = topGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        topFill.property("ADBE Vector Fill Color").setValue([0, 0, 0, 1]);

        var botGrp = bars.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        botGrp.name = "Bottom Bar";
        var botRect = botGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        botRect.property("ADBE Vector Rect Size").setValue([w, barHeight]);
        botRect.property("ADBE Vector Rect Position").setValue([0, h * 0.5 - barHeight * 0.5]);
        var botFill = botGrp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        botFill.property("ADBE Vector Fill Color").setValue([0, 0, 0, 1]);

        ALJAWHAR_AE.setKeyframes(
            bars.property("ADBE Transform Group").property("ADBE Scale"),
            [0, 1.1],
            [
                [100, 128, 100],
                [100, 100, 100]
            ],
            true
        );

        createMasterControlLayer(comp, accent, bg1, bg2, opts.glowAmount || 70);
    }

    function buildJawharScene(payload) {
        var proj = ALJAWHAR_AE.ensureProject();
        var sceneId = payload.sceneId || "jawhar-product-showcase";
        var width = payload.width || 1920;
        var height = payload.height || 1080;
        var fps = payload.fps || 30;
        var duration = payload.durationSeconds || 7;

        var defaultNames = {
            "jawhar-product-showcase": "AJ_Scene_Product_Showcase",
            "jawhar-luxury-perfume": "AJ_Scene_Luxury_Perfume",
            "jawhar-food-bistro": "AJ_Scene_Food_Bistro",
            "jawhar-tech-launch": "AJ_Scene_Tech_Launch",
            "jawhar-cinematic-promo": "AJ_Scene_Cinematic_Promo"
        };

        var rootFolder = ALJAWHAR_AE.ensureFolder("AL-JAWHAR");
        var scenesFolder = ALJAWHAR_AE.ensureFolder("Scenes", rootFolder);
        var mediaFolder = ALJAWHAR_AE.ensureFolder("Media Placeholders", rootFolder);

        app.beginUndoGroup("AL-JAWHAR: Build Scene (" + sceneId + ")");
        try {
            var compName = ALJAWHAR_AE.uniqueCompName(defaultNames[sceneId] || "AJ_Scene_Custom");
            var comp = proj.items.addComp(compName, width, height, 1, duration, fps);
            comp.parentFolder = scenesFolder;

            switch (sceneId) {
                case "jawhar-product-showcase":
                    buildProductShowcase(comp, payload, mediaFolder);
                    break;
                case "jawhar-luxury-perfume":
                    buildLuxuryPerfume(comp, payload, mediaFolder);
                    break;
                case "jawhar-food-bistro":
                    buildFoodBistro(comp, payload, mediaFolder);
                    break;
                case "jawhar-tech-launch":
                    buildTechLaunch(comp, payload, mediaFolder);
                    break;
                case "jawhar-cinematic-promo":
                    buildCinematicPromo(comp, payload, mediaFolder);
                    break;
                default:
                    throw new Error("Unsupported Jawhar Scene ID: " + sceneId);
            }

            try {
                comp.openInViewer();
            } catch (viewerErr) {
                // Headless AE (-noui) may not have a viewer window
            }

            return {
                compName: comp.name,
                sceneId: sceneId,
                width: comp.width,
                height: comp.height,
                fps: comp.frameRate,
                duration: comp.duration,
                numLayers: comp.numLayers,
                totalKeyframes: ALJAWHAR_AE.countCompKeyframes(comp)
            };
        } finally {
            app.endUndoGroup();
        }
    }

    function updateActiveSceneControls(payload) {
        var comp = app.project ? app.project.activeItem : null;
        if (!comp || !(comp instanceof CompItem)) {
            throw new Error("No active composition selected in After Effects.");
        }

        app.beginUndoGroup("AL-JAWHAR: Update Scene Controls");
        try {
            var updatedFields = [];
            var ctrl = comp.layer("01_CTRL_MASTER");
            if (ctrl) {
                var fxParade = ctrl.property("ADBE Effect Parade");
                if (payload.accentHex && fxParade.property("Accent Color")) {
                    fxParade.property("Accent Color").property("ADBE Color Control-0001").setValue(
                        ALJAWHAR_AE.hexToRgba(payload.accentHex, 1)
                    );
                    updatedFields.push("Accent Color");
                }
                if (payload.bgPrimaryHex && fxParade.property("Background Primary")) {
                    fxParade.property("Background Primary").property("ADBE Color Control-0001").setValue(
                        ALJAWHAR_AE.hexToRgba(payload.bgPrimaryHex, 1)
                    );
                    updatedFields.push("Background Primary");
                }
                if (payload.bgSecondaryHex && fxParade.property("Background Secondary")) {
                    fxParade.property("Background Secondary").property("ADBE Color Control-0001").setValue(
                        ALJAWHAR_AE.hexToRgba(payload.bgSecondaryHex, 1)
                    );
                    updatedFields.push("Background Secondary");
                }
                if (typeof payload.glowAmount === "number" && fxParade.property("Glow Intensity")) {
                    fxParade.property("Glow Intensity").property("ADBE Slider Control-0001").setValue(
                        payload.glowAmount
                    );
                    updatedFields.push("Glow Intensity");
                }
            }

            // Update matching text layers cleanly
            var i, lyr, docProp, doc;
            for (i = 1; i <= comp.numLayers; i += 1) {
                lyr = comp.layer(i);
                if (lyr instanceof TextLayer) {
                    docProp = lyr.property("ADBE Text Properties").property("ADBE Text Document");
                    doc = docProp.value;
                    if (
                        payload.badgeText &&
                        (lyr.name === "02_TEXT_BRAND_TAG" ||
                            lyr.name === "02_TEXT_MAISON" ||
                            lyr.name === "02_TEXT_KITCHEN_BADGE" ||
                            lyr.name === "02_TEXT_SPEC_OVERLINE" ||
                            lyr.name === "02_TEXT_STUDIO_CREDIT")
                    ) {
                        doc.text = payload.badgeText;
                        docProp.setValue(doc);
                        updatedFields.push(lyr.name);
                    } else if (
                        payload.headlineText &&
                        (lyr.name === "02_TEXT_PRODUCT_TITLE" ||
                            lyr.name === "02_TEXT_FRAGRANCE" ||
                            lyr.name === "02_TEXT_DISH_NAME" ||
                            lyr.name === "02_TEXT_TECH_HEADLINE" ||
                            lyr.name === "02_TEXT_MAIN_TITLE")
                    ) {
                        doc.text = payload.headlineText;
                        docProp.setValue(doc);
                        updatedFields.push(lyr.name);
                    } else if (
                        payload.ctaText &&
                        (lyr.name === "02_TEXT_CTA_BADGE" ||
                            lyr.name === "02_TEXT_NOTE" ||
                            lyr.name === "02_TEXT_PRICE_TAG" ||
                            lyr.name === "02_TEXT_METRIC_ROW" ||
                            lyr.name === "02_TEXT_RELEASE_DATE")
                    ) {
                        doc.text = payload.ctaText;
                        docProp.setValue(doc);
                        updatedFields.push(lyr.name);
                    }
                }
            }

            return {
                compName: comp.name,
                updatedCount: updatedFields.length,
                updatedFields: updatedFields
            };
        } finally {
            app.endUndoGroup();
        }
    }

    return {
        buildJawharScene: buildJawharScene,
        updateActiveSceneControls: updateActiveSceneControls
    };
}());
