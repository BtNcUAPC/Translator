// ==UserScript==

// @name         xCloud UA Translator
// @namespace    https://github.com/btncua
// @version      1.0.0
// @author       btncua
// @match        https://www.xbox.com/en-US/play*
// @run-at       document-start
// @icon         https://www.google.com/s2/favicons?sz=128&domain=xbox.com
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @description

// ==/UserScript==

(function () {
    'use strict';

    document.documentElement.style.opacity = "0";

    let dict = {};
    let started = false;

    const cache = JSON.parse(localStorage.getItem("UATranslatorCache") || "{}");

    function saveCache() {
        localStorage.setItem("UATranslatorCache", JSON.stringify(cache));
    }

    function translateLine(text) {
        if (!text) return null;

        const cleanedText = text.replace(/\s+/g, " ").trim();

        if (dict[cleanedText]) {
            cache[cleanedText] = dict[cleanedText];
            saveCache();
            return dict[cleanedText];
        }

        if (cache[cleanedText]) {
            return cache[cleanedText];
        }

        const firstSpaceIndex = cleanedText.indexOf(" ");

        if (firstSpaceIndex !== -1) {
            const prefix = cleanedText.slice(0, firstSpaceIndex);
            const remainingText = cleanedText.slice(firstSpaceIndex + 1);

            const translatedPrefix = dict[prefix] || prefix;
            const translatedRemaining = dict[remainingText] || remainingText;

            if (
                translatedPrefix !== prefix ||
                translatedRemaining !== remainingText
            ) {
                const translated = translatedPrefix + " " + translatedRemaining;

                if (translated !== text) {
                    cache[cleanedText] = translated;
                    saveCache();
                    return translated;
                }
            }
        }

        return dict[cleanedText] || text;
    }

    function processTextNodes(node) {
        if (!node) return;

        if (node.nodeType === Node.TEXT_NODE) {
            const original = node.textContent;
            const translated = translateLine(original);

            if (translated && translated !== original) {
                node.textContent = translated;
            }

            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        if (
            node.tagName === "SCRIPT" ||
            node.tagName === "STYLE" ||
            node.tagName === "NOSCRIPT"
        ) {
            return;
        }

        node.childNodes.forEach(processTextNodes);
    }

    function translateAttributes(el) {
        if (!el?.hasAttribute) return;

        const attrs = [
            "placeholder",
            "title",
            "aria-label"
        ];

        for (const attr of attrs) {
            if (el.hasAttribute(attr)) {
                const value = el.getAttribute(attr);
                const translated = translateLine(value);

                if (translated && translated !== value) {
                    el.setAttribute(attr, translated);
                }
            }
        }
    }

    function translateAll() {
        processTextNodes(document.body);
        document.querySelectorAll("*").forEach(translateAttributes);
    }

    function onReady() {
        if (started) return;

        if (!document.body) {
            requestAnimationFrame(onReady);
            return;
        }

        started = true;

        const observer = new MutationObserver(mutations => {
            for (const mutation of mutations) {

                if (mutation.type === "characterData") {
                    processTextNodes(mutation.target);
                }

                if (mutation.type === "attributes") {
                    translateAttributes(mutation.target);
                }

                if (mutation.addedNodes.length > 0) {
                    for (const node of mutation.addedNodes) {

                        processTextNodes(node);

                        if (node.nodeType === Node.ELEMENT_NODE) {
                            translateAttributes(node);
                            node.querySelectorAll?.("*")
                                .forEach(translateAttributes);
                        }
                    }
                }
            }
        });

        observer.observe(document.body, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true
        });

        translateAll();

        document.documentElement.style.opacity = "";
    }

    function startWhenReady() {
        if (!document.body) {
            requestAnimationFrame(startWhenReady);
            return;
        }

        onReady();
    }

    GM_xmlhttpRequest({
        method: "GET",
        url: "https://raw.githubusercontent.com/BtNcUAPC/Dictionary/main/dict.json",

        onload(response) {
            try {
                dict = JSON.parse(response.responseText);
                startWhenReady();
            } catch {
                document.documentElement.style.opacity = "";
            }
        },

        onerror() {
            document.documentElement.style.opacity = "";
        }
    });

})();
