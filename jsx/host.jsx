/*
 * AL-JAWHAR After Effects Host Engine
 * Strict ES3 ExtendScript entrypoint.
 */

#include "lib/json2.jsx"
#include "lib/ae_helpers.jsx"
#include "modules/scene_inspector.jsx"
#include "modules/scene_builder.jsx"
#include "modules/background_builder.jsx"

var ALJAWHAR = (function () {
    "use strict";

    function ok(data) {
        return JSON.stringify({
            ok: true,
            data: data,
            error: null
        });
    }

    function fail(code, message, line) {
        return JSON.stringify({
            ok: false,
            data: null,
            error: {
                code: String(code || "ERR_EXTENDSCRIPT_RUNTIME"),
                message: String(message || "Unknown ExtendScript error"),
                line: typeof line === "number" ? line : null
            }
        });
    }

    function getHostInfo() {
        var projectFile = null;
        if (app.project && app.project.file) {
            projectFile = app.project.file.fsName;
        }
        return {
            appName: app.appName,
            version: app.version,
            buildName: app.buildName,
            buildNumber: app.buildNumber,
            isoLanguage: app.isoLanguage,
            os: $.os,
            projectOpen: Boolean(app.project),
            projectFile: projectFile,
            numItems: app.project ? app.project.numItems : 0,
            effectsCount: app.effects ? app.effects.length : 0
        };
    }

    function getActiveProjectSummary() {
        if (!app.project) {
            return {
                hasProject: false,
                file: null,
                numItems: 0,
                activeCompName: null
            };
        }
        var active = app.project.activeItem;
        var activeName = (active && active instanceof CompItem) ? active.name : null;
        return {
            hasProject: true,
            file: app.project.file ? app.project.file.fsName : null,
            numItems: app.project.numItems,
            activeCompName: activeName
        };
    }

    function pickMediaFile() {
        var f = File.openDialog("Select Image or Video for Jawhar Scene Placeholder");
        if (!f) {
            return { selected: false, path: null, name: null };
        }
        return { selected: true, path: f.fsName, name: f.name };
    }

    function dispatch(action, payloadJson) {
        try {
            var payload = {};
            if (payloadJson && typeof payloadJson === "string" && payloadJson.length > 0) {
                payload = JSON.parse(payloadJson);
            }

            switch (action) {
                case "ping":
                    return ok({
                        pong: true,
                        engine: "ExtendScript",
                        version: app.version,
                        echo: payload
                    });

                case "getHostInfo":
                    return ok(getHostInfo());

                case "getActiveProjectSummary":
                    return ok(getActiveProjectSummary());

                case "inspectActiveComp":
                    return ok(ALJAWHAR_SCENE.inspectActiveComp());

                case "buildJawharScene":
                    return ok(ALJAWHAR_SCENE_BUILDER.buildJawharScene(payload));

                case "updateActiveSceneControls":
                    return ok(ALJAWHAR_SCENE_BUILDER.updateActiveSceneControls(payload));

                case "buildBackground":
                    return ok(ALJAWHAR_BG_BUILDER.buildBackground(payload));

                case "pickMediaFile":
                    return ok(pickMediaFile());

                default:
                    return fail("ERR_UNKNOWN_ACTION", "Unknown host action: " + action, null);
            }
        } catch (err) {
            return fail(
                "ERR_EXTENDSCRIPT_RUNTIME",
                err && err.message ? err.message : String(err),
                err && typeof err.line === "number" ? err.line : null
            );
        }
    }

    return {
        dispatch: dispatch
    };
}());
