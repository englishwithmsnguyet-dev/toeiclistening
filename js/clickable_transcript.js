/* Clickable Transcript Audio (Original MP3 + 0.01s Timestamps)
 * Autoplay-safe: caches decoded AudioBuffers synchronously; on click before decode finishes,
 * starts background decode AND immediately falls back synchronously to HTML5 <audio>.
 */
(function () {
    "use strict";

    var decodedBuffers = new Map();
    var decodingUrls = new Set();
    var audioRegistry = new Map(); // normalizedUrl -> { audio, isMain: boolean, resetUi?: fn }
    var audioCtx = null;
    var activeSource = null;
    var activeFallback = null;
    var activeFallbackRaf = null;
    var activeEl = null;

    function normUrlKey(url) {
        if (!url) return "";
        try {
            var u = new URL(url, window.location.href);
            return u.pathname.replace(/^\/+/, "");
        } catch (e) {
            return String(url).split("?")[0].replace(/^\/+/, "");
        }
    }

    function normalizeQuotes(s) {
        return String(s || "")
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201C\u201D]/g, '"');
    }

    function getAudioCtx() {
        if (!audioCtx) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(function () {});
        }
        return audioCtx;
    }

    function preDecode(url) {
        var key = normUrlKey(url);
        if (!key || decodedBuffers.has(key) || decodingUrls.has(key)) return;
        decodingUrls.add(key);
        var ctx = getAudioCtx();
        if (!ctx) return;
        fetch(url)
            .then(function (r) {
                if (!r.ok) throw new Error("HTTP " + r.status);
                return r.arrayBuffer();
            })
            .then(function (ab) {
                return ctx.decodeAudioData(ab);
            })
            .then(function (buf) {
                decodedBuffers.set(key, buf);
            })
            .catch(function () {})
            .finally(function () {
                decodingUrls.delete(key);
            });
    }

    function registerAudio(audioUrl, audioEl, opts) {
        var key = normUrlKey(audioUrl);
        if (!key || !audioEl) return;
        audioRegistry.set(key, {
            audio: audioEl,
            isMain: !!(opts && opts.isMain),
            resetUi: opts && opts.resetUi ? opts.resetUi : null,
        });
    }

    function findFallbackEntry(audioUrl, elements) {
        var target = normUrlKey(audioUrl);
        if (elements && elements.length) {
            for (var i = 0; i < elements.length; i++) {
                var el = elements[i];
                var src = el.currentSrc || el.getAttribute("src") || el.src || "";
                if (normUrlKey(src) === target) {
                    return { audio: el, isMain: el.dataset && el.dataset.role === "main", resetUi: null };
                }
            }
        }
        var reg = audioRegistry.get(target);
        if (reg) return reg;
        return null;
    }

    function stopActive(skipPauseMain) {
        if (activeSource) {
            try {
                activeSource.onended = null;
                activeSource.stop();
            } catch (e) {}
            activeSource = null;
        }
        if (activeFallbackRaf) {
            cancelAnimationFrame(activeFallbackRaf);
            activeFallbackRaf = null;
        }
        if (activeFallback) {
            try {
                activeFallback.audio.pause();
            } catch (e) {}
            if (activeFallback.isMain && !skipPauseMain && typeof activeFallback.resetUi === "function") {
                activeFallback.resetUi();
            }
            activeFallback = null;
        }
        if (activeEl) {
            activeEl.classList.remove("is-playing");
            activeEl = null;
        }
    }

    function pauseAllRegistered(exceptAudio) {
        audioRegistry.forEach(function (entry) {
            if (entry.audio !== exceptAudio && !entry.audio.paused) {
                try {
                    entry.audio.pause();
                } catch (e) {}
                if (typeof entry.resetUi === "function") entry.resetUi();
            }
        });
    }

    function playSegment(spanEl, audioUrl, start, end) {
        var wasSame = activeEl === spanEl;
        stopActive(false);
        if (wasSame) return;

        var key = normUrlKey(audioUrl);
        var dur = Math.max(0.1, end - start);
        if (typeof window.stopGlobalAudio === "function") {
            window.stopGlobalAudio();
        }
        activeEl = spanEl;
        spanEl.classList.add("is-playing");

        // 1. Fast path: already decoded AudioBuffer (sample-exact, zero seek jitter)
        var buf = decodedBuffers.get(key);
        if (buf) {
            pauseAllRegistered(null);
            var ctx = getAudioCtx();
            if (ctx) {
                var src = ctx.createBufferSource();
                src.buffer = buf;
                src.connect(ctx.destination);
                src.onended = function () {
                    if (activeSource === src) {
                        activeSource = null;
                        if (activeEl === spanEl) {
                            spanEl.classList.remove("is-playing");
                            activeEl = null;
                        }
                    }
                };
                activeSource = src;
                try {
                    src.start(0, Math.max(0, Math.min(start, buf.duration - 0.05)), Math.min(dur, buf.duration - start));
                    return;
                } catch (e) {
                    activeSource = null;
                }
            }
        }

        // 2. Cold path: kick off background decode AND synchronously fall back to HTML5 <audio>
        preDecode(audioUrl);
        var domAudios = typeof document !== "undefined" ? document.querySelectorAll("audio") : [];
        var entry = findFallbackEntry(audioUrl, domAudios);
        if (!entry) {
            var tmp = new Audio(audioUrl);
            tmp.preload = "auto";
            entry = { audio: tmp, isMain: false, resetUi: null };
            audioRegistry.set(key, entry);
        }
        pauseAllRegistered(entry.audio);
        activeFallback = entry;
        var a = entry.audio;
        try {
            a.currentTime = Math.max(0, start);
        } catch (e) {
            var onMeta = function () {
                a.removeEventListener("loadedmetadata", onMeta);
                try { a.currentTime = Math.max(0, start); } catch (err) {}
            };
            a.addEventListener("loadedmetadata", onMeta);
        }
        var p = a.play();
        if (p && typeof p.catch === "function") {
            p.catch(function () {
                if (activeEl === spanEl) {
                    spanEl.classList.remove("is-playing");
                    activeEl = null;
                }
            });
        }
        var tick = function () {
            if (activeFallback !== entry) return;
            if (a.ended || a.paused || a.currentTime >= end - 0.015) {
                try { a.pause(); } catch (e) {}
                if (entry.isMain && typeof entry.resetUi === "function") entry.resetUi();
                activeFallback = null;
                activeFallbackRaf = null;
                if (activeEl === spanEl) {
                    spanEl.classList.remove("is-playing");
                    activeEl = null;
                }
                return;
            }
            activeFallbackRaf = requestAnimationFrame(tick);
        };
        activeFallbackRaf = requestAnimationFrame(tick);
    }

    // Parse HTML string into plain text + per-character open-tag stack so inline tags
    // (<span>, <strong>, <em>, etc.) stay cleanly balanced inside each clickable sentence span.
    var VOID_TAGS = { br: true, hr: true, img: true, input: true };

    function parseHtmlChars(htmlStr) {
        var chars = [];
        var stack = [];
        var re = /(<\/?[^>]+>)/g;
        var pos = 0;
        var m;
        while ((m = re.exec(htmlStr)) !== null) {
            if (m.index > pos) {
                var txt = htmlStr.slice(pos, m.index);
                for (var i = 0; i < txt.length; i++) {
                    chars.push({ ch: txt[i], tags: stack.slice() });
                }
            }
            var tag = m[1];
            var closeM = tag.match(/^<\/\s*([a-zA-Z0-9]+)/);
            var openM = tag.match(/^<\s*([a-zA-Z0-9]+)(?:\s|>|\/)/);
            if (closeM) {
                var cname = closeM[1].toLowerCase();
                for (var j = stack.length - 1; j >= 0; j--) {
                    if (stack[j].name === cname) {
                        stack.splice(j, 1);
                        break;
                    }
                }
            } else if (openM) {
                var oname = openM[1].toLowerCase();
                if (!VOID_TAGS[oname] && !/\/>$/.test(tag)) {
                    stack.push({ name: oname, open: tag });
                } else {
                    chars.push({ ch: tag, isVoid: true, tags: stack.slice() });
                }
            }
            pos = re.lastIndex;
        }
        if (pos < htmlStr.length) {
            var tail = htmlStr.slice(pos);
            for (var k = 0; k < tail.length; k++) {
                chars.push({ ch: tail[k], tags: stack.slice() });
            }
        }
        return chars;
    }

    function renderSliceWithTags(chars, lo, hi) {
        var out = "";
        var cur = [];
        function tagsEqual(a, b) {
            if (a.length !== b.length) return false;
            for (var i = 0; i < a.length; i++) {
                if (a[i].open !== b[i].open) return false;
            }
            return true;
        }
        for (var i = lo; i < hi; i++) {
            var c = chars[i];
            if (!tagsEqual(cur, c.tags)) {
                var common = 0;
                while (common < cur.length && common < c.tags.length && cur[common].open === c.tags[common].open) {
                    common++;
                }
                for (var r = cur.length - 1; r >= common; r--) {
                    out += "</" + cur[r].name + ">";
                }
                for (var a = common; a < c.tags.length; a++) {
                    out += c.tags[a].open;
                }
                cur = c.tags;
            }
            out += c.ch;
        }
        for (var z = cur.length - 1; z >= 0; z--) {
            out += "</" + cur[z].name + ">";
        }
        return out;
    }

    function resolveAudioUrl(audioFile, part) {
        if (!audioFile) return "";
        var clean = String(audioFile);
        if (part === "part03" && clean.indexOf("media") === 0 && clean.indexOf("/") === -1) {
            clean = "part03/" + clean;
        }
        return clean.indexOf("media/") === 0 ? clean : "media/" + clean;
    }

    function resolveAudioKey(audioFile, part) {
        if (!audioFile) return "";
        var clean = String(audioFile).split("?")[0];
        if (part === "part03" && clean.indexOf("media") === 0 && clean.indexOf("/") === -1) {
            clean = "part03/" + clean;
        }
        return clean;
    }

    function getTimestampEntry(audioFile, part) {
        var key = resolveAudioKey(audioFile, part);
        if (!key) return null;
        var maps = [
            window.part03Timestamps,
            window.part04Timestamps,
            window.part02Timestamps,
            window.part01Timestamps,
        ];
        for (var i = 0; i < maps.length; i++) {
            var m = maps[i];
            if (m && m[key]) return { key: key, url: resolveAudioUrl(audioFile, part), entry: m[key] };
        }
        return null;
    }

    function wrapLineHtml(formattedHtml, speakerPrefixHtml, audioFile, lineIdx, part) {
        var found = getTimestampEntry(audioFile, part);
        if (!found || !found.entry || !found.entry.s) {
            return speakerPrefixHtml + formattedHtml;
        }
        var lineSents = found.entry.s.filter(function (item) {
            return item[3] === lineIdx;
        });
        if (!lineSents.length) {
            return speakerPrefixHtml + formattedHtml;
        }

        var chars = parseHtmlChars(formattedHtml);
        var plain = "";
        for (var i = 0; i < chars.length; i++) {
            plain += chars[i].isVoid ? " " : chars[i].ch;
        }
        var plainNorm = normalizeQuotes(plain);
        var ranges = [];
        var cursor = 0;
        for (var si = 0; si < lineSents.length; si++) {
            var st = lineSents[si];
            var target = normalizeQuotes(st[2]).trim();
            if (!target) continue;
            var hit = plainNorm.indexOf(target, cursor);
            if (hit === -1) {
                // Retry ignoring whitespace differences on first 24 chars
                var head = target.slice(0, Math.min(24, target.length));
                hit = plainNorm.indexOf(head, cursor);
                if (hit === -1) continue;
                var tailEnd = Math.min(chars.length, hit + target.length);
                // Snap end forward to punctuation if close
                var look = plainNorm.slice(Math.max(hit, tailEnd - 6), Math.min(chars.length, tailEnd + 12));
                var pm = look.match(/[.?!]["')\]]*/);
                if (pm) tailEnd = Math.max(hit, tailEnd - 6) + pm.index + pm[0].length;
                ranges.push({ lo: hit, hi: tailEnd, start: st[0], end: st[1] });
                cursor = tailEnd;
            } else {
                var hi = hit + target.length;
                ranges.push({ lo: hit, hi: hi, start: st[0], end: st[1] });
                cursor = hi;
            }
        }
        if (!ranges.length) {
            return speakerPrefixHtml + formattedHtml;
        }

        var out = speakerPrefixHtml;
        var pos = 0;
        var safeUrl = found.url.replace(/"/g, "&quot;");
        for (var r = 0; r < ranges.length; r++) {
            var rg = ranges[r];
            if (rg.lo > pos) out += renderSliceWithTags(chars, pos, rg.lo);
            out += '<span class="transcript-sentence" role="button" tabindex="0" data-audio="' + safeUrl +
                '" data-start="' + rg.start + '" data-end="' + rg.end + '">' +
                renderSliceWithTags(chars, rg.lo, rg.hi) + '</span>';
            pos = rg.hi;
        }
        if (pos < chars.length) out += renderSliceWithTags(chars, pos, chars.length);
        return out;
    }

    function handleActivate(el) {
        var url = el.getAttribute("data-audio");
        var start = parseFloat(el.getAttribute("data-start"));
        var end = parseFloat(el.getAttribute("data-end"));
        if (!url || !isFinite(start) || !isFinite(end) || end <= start) return;
        playSegment(el, url, start, end);
    }

    if (typeof document !== "undefined") {
        document.addEventListener("click", function (ev) {
            var target = ev.target && ev.target.closest ? ev.target.closest(".transcript-sentence") : null;
            if (!target) return;
            ev.stopPropagation();
            handleActivate(target);
        });
        document.addEventListener("keydown", function (ev) {
            if (ev.key !== "Enter" && ev.key !== " ") return;
            var target = ev.target && ev.target.closest ? ev.target.closest(".transcript-sentence") : null;
            if (!target) return;
            ev.preventDefault();
            ev.stopPropagation();
            handleActivate(target);
        });
    }

    window.clickableTranscript = {
        registerAudio: registerAudio,
        preDecode: preDecode,
        stopActive: stopActive,
        wrapLineHtml: wrapLineHtml,
        hasTimestamps: function (audioFile, part) { return !!getTimestampEntry(audioFile, part); },
        // Exposed for unit tests
        _test: {
            findFallbackEntry: findFallbackEntry,
            normUrlKey: normUrlKey,
            normalizeQuotes: normalizeQuotes,
            wrapLineHtml: wrapLineHtml,
        },
    };
})();
