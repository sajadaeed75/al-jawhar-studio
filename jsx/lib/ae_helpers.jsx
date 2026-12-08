/*
 * AL-JAWHAR Shared ExtendScript ES3 Helpers
 * Strict ES3 compatible (no modern syntax).
 */

var ALJAWHAR_AE = (function () {
    "use strict";

    function ensureProject() {
        if (!app.project) {
            app.newProject();
        }
        return app.project;
    }

    function ensureFolder(name, parentFolder) {
        var proj = ensureProject();
        var targetParent = parentFolder || proj.rootFolder;
        var i, item;
        for (i = 1; i <= proj.numItems; i += 1) {
            item = proj.item(i);
            if (item instanceof FolderItem && item.name === name && item.parentFolder === targetParent) {
                return item;
            }
        }
        var folder = proj.items.addFolder(name);
        if (targetParent && targetParent !== proj.rootFolder) {
            folder.parentFolder = targetParent;
        }
        return folder;
    }

    function hexToRgb(hex, fallback) {
        var fb = fallback || [0.83, 0.69, 0.39];
        if (!hex || typeof hex !== "string") {
            return fb;
        }
        var clean = hex.replace("#", "");
        if (clean.length !== 6) {
            return fb;
        }
        var r = parseInt(clean.substring(0, 2), 16) / 255;
        var g = parseInt(clean.substring(2, 4), 16) / 255;
        var b = parseInt(clean.substring(4, 6), 16) / 255;
        if (isNaN(r) || isNaN(g) || isNaN(b)) {
            return fb;
        }
        return [r, g, b];
    }

    function hexToRgba(hex, alpha, fallback) {
        var rgb = hexToRgb(hex, fallback);
        return [rgb[0], rgb[1], rgb[2], typeof alpha === "number" ? alpha : 1];
    }

    function uniqueCompName(baseName) {
        var proj = ensureProject();
        var existing = {};
        var i;
        for (i = 1; i <= proj.numItems; i += 1) {
            if (proj.item(i) instanceof CompItem) {
                existing[proj.item(i).name] = true;
            }
        }
        if (!existing[baseName]) {
            return baseName;
        }
        var idx = 2;
        while (existing[baseName + "_" + idx]) {
            idx += 1;
        }
        return baseName + "_" + idx;
    }

    function addColorControl(layer, controlName, hexColor) {
        var fx = layer.property("ADBE Effect Parade").addProperty("ADBE Color Control");
        fx.name = controlName;
        fx.property("ADBE Color Control-0001").setValue(hexToRgba(hexColor, 1));
        return fx;
    }

    function addSliderControl(layer, controlName, value) {
        var fx = layer.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
        fx.name = controlName;
        fx.property("ADBE Slider Control-0001").setValue(value);
        return fx;
    }

    function addCheckboxControl(layer, controlName, checked) {
        var fx = layer.property("ADBE Effect Parade").addProperty("ADBE Checkbox Control");
        fx.name = controlName;
        fx.property("ADBE Checkbox Control-0001").setValue(checked ? 1 : 0);
        return fx;
    }

    function applyBezierEase(prop, keyIndex, inInfluence, outInfluence) {
        try {
            var infIn = typeof inInfluence === "number" ? inInfluence : 75;
            var infOut = typeof outInfluence === "number" ? outInfluence : 35;
            var easeIn = new KeyframeEase(0, infIn);
            var easeOut = new KeyframeEase(0, infOut);

            var pvt = prop.propertyValueType;
            var count = 1;
            if (
                pvt !== PropertyValueType.TwoD_SPATIAL &&
                pvt !== PropertyValueType.ThreeD_SPATIAL
            ) {
                var v = prop.keyValue(keyIndex);
                if (v && typeof v.length === "number") {
                    count = v.length;
                }
            }

            var inArr = [];
            var outArr = [];
            var i;
            for (i = 0; i < count; i += 1) {
                inArr.push(easeIn);
                outArr.push(easeOut);
            }
            prop.setTemporalEaseAtKey(keyIndex, inArr, outArr);
        } catch (e) {
            // Safe fallback: leave linear/default ease if property rejects multi-dim ease
        }
    }

    function setKeyframes(prop, times, values, useBezier) {
        var i;
        for (i = 0; i < times.length; i += 1) {
            prop.setValueAtTime(times[i], values[i]);
        }
        if (useBezier !== false) {
            for (i = 1; i <= prop.numKeys; i += 1) {
                applyBezierEase(prop, i, 72, 32);
            }
        }
    }

    function setEffectProperty(effectObj, matchOrNames, value) {
        var i, prop;
        for (i = 0; i < matchOrNames.length; i += 1) {
            try {
                prop = effectObj.property(matchOrNames[i]);
                if (prop) {
                    prop.setValue(value);
                    return prop;
                }
            } catch (e) {
                // Try next matchName/name candidate
            }
        }
        return null;
    }

    function getEffectProperty(effectObj, matchOrNames) {
        var i, prop;
        for (i = 0; i < matchOrNames.length; i += 1) {
            try {
                prop = effectObj.property(matchOrNames[i]);
                if (prop) {
                    return prop;
                }
            } catch (e) {
                // Try next
            }
        }
        return null;
    }

    function addTextLayer(comp, layerName, textContent, fontSize, hexColor, justification, pos, anchorCenter) {
        var lyr = comp.layers.addText(textContent);
        lyr.name = layerName;
        var textProp = lyr.property("ADBE Text Properties").property("ADBE Text Document");
        var doc = textProp.value;
        doc.fontSize = fontSize;
        doc.fillColor = hexToRgb(hexColor, [1, 1, 1]);
        doc.justification = justification || ParagraphJustification.CENTER_JUSTIFY;
        try {
            doc.font = "SegoeUI-Bold";
        } catch (e1) {
            try {
                doc.font = "Arial-BoldMT";
            } catch (e2) {
                // Keep AE default font
            }
        }
        textProp.setValue(doc);

        if (anchorCenter !== false) {
            try {
                var rect = lyr.sourceRectAtTime(comp.duration * 0.5, false);
                lyr.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([
                    rect.left + rect.width * 0.5,
                    rect.top + rect.height * 0.5
                ]);
            } catch (e3) {
                // Keep default anchor
            }
        }

        if (pos) {
            lyr.property("ADBE Transform Group").property("ADBE Position").setValue(pos);
        }
        return lyr;
    }

    function createMediaPlaceholderPrecomp(compName, width, height, fps, duration, accentHex, labelText, mediaFilePath, mediaFolder) {
        var mediaComp = ensureProject().items.addComp(
            uniqueCompName(compName),
            width,
            height,
            1,
            duration,
            fps
        );
        if (mediaFolder) {
            mediaComp.parentFolder = mediaFolder;
        }

        // Background plate inside precomp (guide layer so user can replace cleanly)
        var bgSolid = mediaComp.layers.addSolid(
            hexToRgb("#12151C"),
            "GUIDE_Drop_Area",
            width,
            height,
            1,
            duration
        );
        bgSolid.guideLayer = true;
        bgSolid.property("ADBE Transform Group").property("ADBE Opacity").setValue(85);

        // Border frame shape (guide layer)
        var frameShape = mediaComp.layers.addShape();
        frameShape.name = "GUIDE_Frame_Border";
        frameShape.guideLayer = true;
        var grp = frameShape.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var rect = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").setValue([width - 24, height - 24]);
        rect.property("ADBE Vector Rect Roundness").setValue(18);
        var stroke = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
        stroke.property("ADBE Vector Stroke Color").setValue(hexToRgba(accentHex, 1));
        stroke.property("ADBE Vector Stroke Width").setValue(4);

        var hintLayer = addTextLayer(
            mediaComp,
            "GUIDE_Instructions",
            labelText + "\rReplace or drop footage inside this precomp",
            Math.max(24, Math.round(width * 0.032)),
            accentHex,
            ParagraphJustification.CENTER_JUSTIFY,
            [width * 0.5, height * 0.5],
            true
        );
        hintLayer.guideLayer = true;

        // If user selected a real local media file, import and fit it cleanly
        if (mediaFilePath && typeof mediaFilePath === "string" && mediaFilePath.length > 0) {
            var mediaFile = new File(mediaFilePath);
            if (mediaFile.exists) {
                try {
                    var imported = ensureProject().importFile(new ImportOptions(mediaFile));
                    if (mediaFolder) {
                        imported.parentFolder = mediaFolder;
                    }
                    var mediaLayer = mediaComp.layers.add(imported);
                    mediaLayer.name = "USER_MEDIA_" + mediaFile.name;
                    if (imported.width > 0 && imported.height > 0) {
                        var sx = (width / imported.width) * 100;
                        var sy = (height / imported.height) * 100;
                        var fitScale = Math.min(sx, sy);
                        mediaLayer.property("ADBE Transform Group").property("ADBE Scale").setValue([fitScale, fitScale]);
                    }
                    mediaLayer.moveToBeginning();
                } catch (impErr) {
                    // Leave placeholder guides visible if import fails
                }
            }
        }

        return mediaComp;
    }

    function createGradientSolid(comp, name, topHex, bottomHex, radial) {
        var solid = comp.layers.addSolid(
            hexToRgb(bottomHex, [0.04, 0.05, 0.07]),
            name,
            comp.width,
            comp.height,
            1,
            comp.duration
        );
        var ramp = solid.property("ADBE Effect Parade").addProperty("ADBE Ramp");
        setEffectProperty(ramp, ["ADBE Ramp-0001", "Start of Ramp"], [comp.width * 0.5, comp.height * 0.15]);
        setEffectProperty(ramp, ["ADBE Ramp-0002", "Start Color"], hexToRgba(topHex, 1));
        setEffectProperty(ramp, ["ADBE Ramp-0003", "End of Ramp"], [comp.width * 0.5, comp.height * 0.95]);
        setEffectProperty(ramp, ["ADBE Ramp-0004", "End Color"], hexToRgba(bottomHex, 1));
        setEffectProperty(ramp, ["ADBE Ramp-0005", "Ramp Shape"], radial ? 2 : 1);

        try {
            var noise = solid.property("ADBE Effect Parade").addProperty("ADBE Noise2");
            setEffectProperty(noise, ["ADBE Noise2-0001", "Amount of Noise"], 1.5);
        } catch (e) {
            // Optional anti-banding noise
        }
        return solid;
    }

    function addMaskVignette(layer, comp, featherPx, expansionPx) {
        var mask = layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        mask.inverted = true;
        mask.maskMode = MaskMode.SUBTRACT;
        var shape = new Shape();
        var rx = comp.width * 0.45;
        var ry = comp.height * 0.45;
        var cx = comp.width * 0.5;
        var cy = comp.height * 0.5;
        var k = 0.5522847498;
        shape.vertices = [
            [cx, cy - ry],
            [cx + rx, cy],
            [cx, cy + ry],
            [cx - rx, cy]
        ];
        shape.inTangents = [
            [-rx * k, 0],
            [0, -ry * k],
            [rx * k, 0],
            [0, ry * k]
        ];
        shape.outTangents = [
            [rx * k, 0],
            [0, ry * k],
            [-rx * k, 0],
            [0, -ry * k]
        ];
        shape.closed = true;
        mask.property("ADBE Mask Shape").setValue(shape);
        mask.property("ADBE Mask Feather").setValue([featherPx || 260, featherPx || 260]);
        mask.property("ADBE Mask Offset").setValue(typeof expansionPx === "number" ? expansionPx : 40);
        return mask;
    }

    function countCompKeyframes(comp) {
        var total = 0;
        var i;
        function walkGroup(group) {
            var p, prop;
            for (p = 1; p <= group.numProperties; p += 1) {
                prop = group.property(p);
                if (prop.propertyType === PropertyType.PROPERTY) {
                    if (prop.numKeys && prop.numKeys > 0) {
                        total += prop.numKeys;
                    }
                } else if (prop.numProperties && prop.numProperties > 0) {
                    walkGroup(prop);
                }
            }
        }
        for (i = 1; i <= comp.numLayers; i += 1) {
            walkGroup(comp.layer(i));
        }
        return total;
    }

    return {
        ensureProject: ensureProject,
        ensureFolder: ensureFolder,
        hexToRgb: hexToRgb,
        hexToRgba: hexToRgba,
        uniqueCompName: uniqueCompName,
        addColorControl: addColorControl,
        addSliderControl: addSliderControl,
        addCheckboxControl: addCheckboxControl,
        setKeyframes: setKeyframes,
        setEffectProperty: setEffectProperty,
        getEffectProperty: getEffectProperty,
        addTextLayer: addTextLayer,
        createMediaPlaceholderPrecomp: createMediaPlaceholderPrecomp,
        createGradientSolid: createGradientSolid,
        addMaskVignette: addMaskVignette,
        countCompKeyframes: countCompKeyframes
    };
}());
