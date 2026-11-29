import { preferences } from "./preferences";
import { t, setLocale, uiLang } from "./locale";
import { type Language, flag, languageOf, names } from "./languages";
import { $, i, modal, close } from "./ui";
const themes = ["Light", "System", "Dark"] as const;
type Theme = (typeof themes)[number];
export function currentTheme(): Theme {
  return themes.find((x) => x === preferences.getItem("cv-theme")) || "System";
}
export function setTheme(theme: string) {
  if (themes.some((x) => x === theme)) {
    preferences.setItem("cv-theme", theme);
    document.documentElement.dataset.theme = theme;
  }
}
export function themeControl(theme: Theme, lang?: string) {
  return /* HTML */ `<div
    class="theme-switch"
    role="group"
    aria-label="${t("Appearance", lang)}"
    style="--position:${themes.indexOf(theme)}"
  >
    ${themes.map((x, n) => /* HTML */ `<button type="button" data-theme-choice="${x}" aria-label="${t(x, lang)}" title="${t(x, lang)}" aria-pressed="${x === theme}">${i((["sun", "monitor", "moon"] as const)[n])}<span>${t(x, lang)}</span></button>`).join("")}
  </div>`;
}
export function appearanceDialog(first: boolean, refresh: () => void) {
  let language = languageOf(uiLang()),
    theme = currentTheme();
  const dialog = $<HTMLDialogElement>("#modal");
  function render() {
    const de = language.startsWith("de");
    modal(
      first ? "Welcome to CVLokal" : "Workspace preferences",
      /* HTML */ `<div class="setup-intro">
          <img src="${import.meta.env.BASE_URL}logo.svg" alt="" />
          <p>
            ${t("Choose the language and appearance of your workspace.", language)}
          </p>
        </div>
        <fieldset class="setup-group">
          <legend>${t("Interface language", language)}</legend>
          <div class="lang-choices">
            ${(["en", de ? language : "de-AT", "cs"] as Language[]).map((l) => /* HTML */ `<button type="button" data-language="${l}" aria-pressed="${language === l}">${flag(l)}${l.startsWith("de") ? "Deutsch" : names[l]}</button>`).join("")}
          </div>
          ${
            de
              ? /* HTML */ `<label class="field region"
                  >${t("German region", language)}<select id="region">
                    ${(["de-AT", "de-DE", "de-CH"] as const).map((x) => /* HTML */ `<option ${x === language ? "selected" : ""} value="${x}">${names[x].split(" · ")[1]}</option>`).join("")}
                  </select></label
                >`
              : ""
          }
        </fieldset>
        <fieldset class="setup-group">
          <legend>${t("Appearance", language)}</legend>
          ${themeControl(theme, language)}
        </fieldset>
        <button type="button" class="primary setup-done" id="setup-save">
          ${t(first ? "Start editing" : "Save", language)} ${i("next")}
        </button>`,
    );
    $("#dialog-title").textContent = t(
      first ? "Welcome to CVLokal" : "Workspace preferences",
      language,
    );
    dialog.querySelectorAll<HTMLButtonElement>("[data-language]").forEach(
      (b) =>
        (b.onclick = () => {
          language = languageOf(b.dataset.language);
          render();
          dialog
            .querySelector<HTMLButtonElement>(
              "[aria-pressed=true][data-language]",
            )
            ?.focus();
        }),
    );
    if (de)
      $("#region").onchange = (e) => {
        language = languageOf((e.target as HTMLSelectElement).value);
        render();
        $("#region").focus();
      };
    dialog.querySelectorAll<HTMLButtonElement>("[data-theme-choice]").forEach(
      (b) =>
        (b.onclick = () => {
          theme = b.dataset.themeChoice as Theme;
          document.documentElement.dataset.theme = theme;
          render();
          dialog
            .querySelector<HTMLButtonElement>(
              "[aria-pressed=true][data-theme-choice]",
            )
            ?.focus();
        }),
    );
    $("#setup-save").onclick = async () => {
      await setLocale(language);
      setTheme(theme);
      preferences.setItem("cv-onboarded", "1");
      close();
      refresh();
    };
  }
  dialog.addEventListener(
    "close",
    () => (document.documentElement.dataset.theme = currentTheme()),
    { once: true },
  );
  render();
}
