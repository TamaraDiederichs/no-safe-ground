import { useEffect } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { useI18n } from "./index";
import { localizeValue, type LocalizedValue } from "./localization-state";
import type { Language } from "./config";

const ATTRS = ["title", "aria-label", "placeholder", "alt", "content"] as const;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CANVAS", "CODE"]);

const originalText = new WeakMap<Text, LocalizedValue>();
const originalAttr = new WeakMap<Element, Map<string, LocalizedValue>>();

function applyTextNode(node: Text, lang: Language) {
  const parent = node.parentElement;
  if (parent && SKIP_TAGS.has(parent.tagName)) return;
  const next = localizeValue(node.nodeValue ?? "", lang, originalText.get(node));
  originalText.set(node, next);
  if (node.nodeValue !== next.value) node.nodeValue = next.value;
}

function applyAttrs(el: Element, lang: Language) {
  for (const attr of ATTRS) {
    const map = originalAttr.get(el) ?? new Map<string, LocalizedValue>();
    const current = el.getAttribute(attr);
    if (current == null) {
      map.delete(attr);
      continue;
    }
    const next = localizeValue(current, lang, map.get(attr));
    map.set(attr, next);
    originalAttr.set(el, map);
    if (current !== next.value) el.setAttribute(attr, next.value);
  }
}

function walk(root: Node, lang: Language) {
  if (root.nodeType === Node.TEXT_NODE) {
    applyTextNode(root as Text, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (SKIP_TAGS.has(el.tagName)) return;
  applyAttrs(el, lang);
  const walker = document.createTreeWalker(
    el,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node) =>
        node.nodeType === Node.ELEMENT_NODE && SKIP_TAGS.has((node as Element).tagName)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    },
  );
  for (let current = walker.nextNode(); current; current = walker.nextNode()) {
    if (current.nodeType === Node.TEXT_NODE) applyTextNode(current as Text, lang);
    else applyAttrs(current as Element, lang);
  }
}

/**
 * Localizes every rendered string without touching component code:
 * text nodes and common text attributes are swapped through the phrase
 * catalogues, and re-applied to anything React renders afterwards.
 * Switching languages never remounts the tree, so game state, progress
 * and animations survive untouched.
 */
export function TextLocalizer() {
  const { lang } = useI18n();
  const router = useRouter();
  const routeKey = useRouterState({ select: (state) => state.location.href });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    let frame = 0;
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    let hydrationTimer = 0;
    const pending = new Set<Node>();

    const flush = () => {
      frame = 0;
      const nodes = [...pending];
      pending.clear();
      for (const node of nodes) {
        if (node.isConnected) walk(node, lang);
      }
    };
    const schedule = (node: Node) => {
      pending.add(node);
      if (!frame) frame = requestAnimationFrame(flush);
    };

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "characterData") schedule(record.target);
        else if (record.type === "attributes" && record.target.nodeType === Node.ELEMENT_NODE)
          schedule(record.target);
        else record.addedNodes.forEach(schedule);
      }
    });
    // Lazy route modules hydrate their SSR text in a pass after the shell.
    // Mutating that text before React has committed it causes a hydration
    // mismatch, so wait until the router reports every match loaded, then
    // let React flush, and only then start translating.
    const begin = () => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (disposed) return;
          walk(root, lang);
          observer.observe(root, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: [...ATTRS],
          });
        });
      });
    };

    const whenReady = () => {
      if (disposed) return;
      if (!router.state.isLoading) {
        hydrationTimer = window.setTimeout(begin, 500);
        return;
      }
      unsubscribe = router.subscribe("onResolved", () => {
        unsubscribe?.();
        hydrationTimer = window.setTimeout(begin, 500);
      });
    };
    void Promise.all(
      router.state.matches.map((match) => {
        const component = router.routesById[match.routeId]?.options.component;
        return component && component.preload?.();
      }),
    ).then(whenReady, whenReady);

    return () => {
      disposed = true;
      unsubscribe?.();
      window.clearTimeout(hydrationTimer);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [lang, routeKey, router]);

  return null;
}