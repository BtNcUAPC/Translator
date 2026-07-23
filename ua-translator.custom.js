(function () {
    'use strict';

    document.documentElement.style.opacity = "0";

    let dict = {};
    let dictLoaded = false;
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
            const translatedRemainingText = dict[remainingText] || remainingText;

            if (
                translatedPrefix !== prefix ||
                translatedRemainingText !== remainingText
            ) {
                const translatedText =
                    translatedPrefix + " " + translatedRemainingText;

                cache[cleanedText] = translatedText;
                saveCache();

                return translatedText;
            }
        }

        return dict[cleanedText] || text;
    }

    function processTextNodes(node) {
        if (!node) return;

        if (node.nodeType === Node.TEXT_NODE) {
            const original = node.textContent;
            const result = translateLine(original);

            if (result && result !== original) {
                node.textContent = result;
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

        for (const a of attrs) {
            if (el.hasAttribute(a)) {
                const val = el.getAttribute(a);
                const tr = translateLine(val);

                if (tr && tr !== val) {
                    el.setAttribute(a, tr);
                }
            }
        }
    }

    function translatePage() {
        processTextNodes(document.body);
        document.querySelectorAll("*").forEach(translateAttributes);
    }

    function tryStart() {
        if (!dictLoaded || started || !document.body) {
            return;
        }

        started = true;

        const observer = new MutationObserver(mutations => {
            for (const m of mutations) {

                if (m.type === "characterData") {
                    processTextNodes(m.target);
                }

                if (m.type === "attributes") {
                    translateAttributes(m.target);
                }

                for (const node of m.addedNodes) {
                    processTextNodes(node);

                    if (node.nodeType === Node.ELEMENT_NODE) {
                        translateAttributes(node);
                        node.querySelectorAll?.("*")
                            .forEach(translateAttributes);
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

        translatePage();

        document.documentElement.style.opacity = "";
    }

    fetch("https://cdn.jsdelivr.net/gh/BtNcUAPC/Dictionary@main/dict.json")
        .then(response => response.json())
        .then(data => {
            dict = data;
            dictLoaded = true;
            tryStart();
        })
        .catch(() => {
            document.documentElement.style.opacity = "";
        });

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", tryStart);
    } else {
        tryStart();
    }

})();
