import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { detectLanguage } from "./config";
import { normalizePhrase, translatePhrase } from "./phrases";
import { localizeValue } from "./localization-state";

describe("language selection", () => {
  test("German browser language selects German", () => {
    assert.equal(detectLanguage(["de-DE", "en-US"]), "de");
  });
  test("English browser language selects English", () => {
    assert.equal(detectLanguage(["en-GB", "de-DE"]), "en");
  });
  test("unsupported browser languages fall back to English", () => {
    assert.equal(detectLanguage(["fr-FR"]), "en");
  });
});

describe("state-preserving localization", () => {
  test("updated story text replaces the previous translation", () => {
    const initial = localizeValue("Die Werkstatt", "en");
    assert.equal(initial.value, "The Workshop");
    assert.equal(localizeValue("Der Wald", "en", initial).value, "The Forest");
  });
  test("switching back restores the current German source", () => {
    const initial = localizeValue("Die Werkstatt", "en");
    const updated = localizeValue("Der Wald", "en", initial);
    assert.equal(localizeValue(updated.value, "de", updated).value, "Der Wald");
  });
  test("unknown dynamic text is not overwritten by stale text", () => {
    const initial = localizeValue("Die Werkstatt", "en");
    assert.equal(localizeValue("New dynamic value", "en", initial).value, "New dynamic value");
  });
  test("removed text is not restored", () => {
    const initial = localizeValue("Die Werkstatt", "en");
    assert.equal(localizeValue("", "en", initial).value, "");
  });
  test("soft hyphens do not prevent phrase lookup", () => {
    assert.equal(normalizePhrase("Entscheidungs\u00adsituationen"), "Entscheidungssituationen");
    assert.equal(translatePhrase("en", "Beispiele für Entscheidungs\u00adsituationen"), "Examples of Decision-Making Situations");
  });
});