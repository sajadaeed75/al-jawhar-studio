/*
 * AL-JAWHAR ES3 JSON Polyfill for Adobe ExtendScript
 * Strict ES3 compatible (no let/const, no arrow functions, no trailing commas).
 */
if (typeof JSON !== "object") {
    JSON = {};
}

(function () {
    "use strict";

    var escapable = /[\\\"\u0000-\u001f\u007f-\u009f\u00ad\u0600-\u0604\u070f\u17b4\u17b5\u200c-\u200f\u2028-\u202f\u2060-\u206f\ufeff\ufff0-\uffff]/g;
    var meta = {
        "\b": "\\b",
        "\t": "\\t",
        "\n": "\\n",
        "\f": "\\f",
        "\r": "\\r",
        "\"": "\\\"",
        "\\": "\\\\"
    };

    function quote(str) {
        escapable.lastIndex = 0;
        return escapable.test(str)
            ? "\"" + str.replace(escapable, function (a) {
                var c = meta[a];
                return typeof c === "string"
                    ? c
                    : "\\u" + ("0000" + a.charCodeAt(0).toString(16)).slice(-4);
            }) + "\""
            : "\"" + str + "\"";
    }

    function str(key, holder) {
        var i, k, v, length, partial;
        var value = holder[key];

        if (value && typeof value === "object" && typeof value.toJSON === "function") {
            value = value.toJSON(key);
        }

        switch (typeof value) {
            case "string":
                return quote(value);
            case "number":
                return isFinite(value) ? String(value) : "null";
            case "boolean":
                return String(value);
            case "object":
                if (!value) {
                    return "null";
                }
                partial = [];
                if (Object.prototype.toString.apply(value) === "[object Array]") {
                    length = value.length;
                    for (i = 0; i < length; i += 1) {
                        partial[i] = str(i, value) || "null";
                    }
                    return partial.length === 0 ? "[]" : "[" + partial.join(",") + "]";
                }
                for (k in value) {
                    if (Object.prototype.hasOwnProperty.call(value, k)) {
                        v = str(k, value);
                        if (v) {
                            partial.push(quote(k) + ":" + v);
                        }
                    }
                }
                return partial.length === 0 ? "{}" : "{" + partial.join(",") + "}";
        }
        return undefined;
    }

    if (typeof JSON.stringify !== "function") {
        JSON.stringify = function (value) {
            return str("", { "": value });
        };
    }

    if (typeof JSON.parse !== "function") {
        JSON.parse = function (text) {
            if (typeof text !== "string" || text === "") {
                throw new SyntaxError("JSON.parse: empty input");
            }
            // Validate JSON tokens before eval in ES3 ExtendScript
            var sanitized = text
                .replace(/\\(?:["\\\/bfnrt]|u[0-9a-fA-F]{4})/g, "@")
                .replace(/"[^"\\\n\r]*"|true|false|null|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g, "]")
                .replace(/(?:^|:|,)(?:\s*\[)+/g, "");
            if (/^[\],:{}\s]*$/.test(sanitized)) {
                return eval("(" + text + ")");
            }
            throw new SyntaxError("JSON.parse: invalid JSON");
        };
    }
}());
