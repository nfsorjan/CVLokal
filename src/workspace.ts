import { languageOf, names, flag } from "./languages";
import { currentTheme, themeControl } from "./appearance";
import { uiLang } from "./locale";
import { type Resume } from "./domain";
import { i, btn, h, kindIcon } from "./ui";
import { t } from "./locale";
export function shell(r: Resume, selected: string, design: boolean) {
  const nav = (key: string, icon: Parameters<typeof i>[0], label: string) =>
    /* HTML */ `<button
      data-action="section:${key}"
      ${selected === key && !design ? 'aria-current="step"' : ""}
      class="sectionlink ${selected === key && !design ? "current" : ""}"
    >
      ${i(icon)}<span>${h(t(label))}</span>${selected === key && !design ? '<b class="navdot"></b>' : ""}
    </button>`;
  return /* HTML */ `<aside class="sidebar">
      <div class="brand">
        <img src="${import.meta.env.BASE_URL}logo.svg" alt="" /><b
          >CV<span>Lokal</span></b
        >${btn("collapse", "collapse", "Collapse navigation", "iconbtn", true)}
      </div>
      <div class="sidebody">
        <div class="eyebrow">${t("Workspace")}</div>
        ${btn("library", "folder", "My CVs", "sidebtn")}${btn("variant", "language", "Language versions", "sidebtn")}
        <div class="sidediv"></div>
        <div class="sidehead">
          <div class="eyebrow">${t("CV sections")}</div>
          ${btn("manage", "sliders", "Manage sections", "iconbtn", true)}
        </div>
        <nav>
          ${nav("personal", "user", "Personal details")}${r.sections.map((s) => nav(s.id, kindIcon(s.kind), s.name)).join("")}
        </nav>
        ${btn("addsection", "plus", "Add section", "addsection")}
      </div>
      <div class="sidefoot">
        ${btn("settings", "settings", "Settings", "sidebtn")}${btn("privacy", "shield", "Privacy & storage", "sidebtn")}
        <div class="side-preferences">
          <button data-action="appearance" class="side-language">
            ${flag(languageOf(uiLang()))}${names[languageOf(uiLang())]}${i("down")}</button
          >${themeControl(currentTheme())}
        </div>
        <div class="localcard">
          <span class="localicon">${i("lock")}</span>
          <div>
            <b>${t("Local workspace")}</b
            ><small>${t("Your data stays on this device.")}</small>
          </div>
        </div>
      </div>
    </aside>
    <main>
      <header class="topbar">
        <div class="crumb">
          ${btn("collapse", "menu", "Navigation", "iconbtn navtoggle", true)}${btn("library", "folder", "My CVs", "crumbbtn")}${i("right")}<b
            >${t("CV editor")}</b
          >
        </div>
        <div class="topactions">
          <span id="network" aria-live="polite"></span
          ><span id="status" role="status"></span
          ><span class="vline"></span
          >${btn("undo", "undo", "Undo", "iconbtn", true)}${btn("redo", "redo", "Redo", "iconbtn", true)}<button
            class="primary"
            data-action="export"
          >
            ${i("download")}${t("Export")}${i("down")}
          </button>
        </div>
      </header>
      <div class="documentbar">
        <div class="docicon">${i("file")}</div>
        <div>
          <div class="doctitle">
            <h1>${h(r.title)}</h1>
            ${btn("rename", "pencil", "Rename", "iconbtn", true)}
          </div>
          <div class="docmeta">
            <button class="version-link" data-action="variant">
              ${flag(r.language)}${names[r.language]}${i("down")}</button
            ><b>·</b><span>${i("template")}${h(r.design.template)}</span><b>·</b
            ><span>${r.design.page}</span>
          </div>
        </div>
        <div class="tabs">
          ${btn("content", "edit", "Edit content", !design ? "active" : "")}${btn("design", "palette", "Design", design ? "active" : "")}
        </div>
      </div>
      <div class="mobilemodes">
        ${btn("mobileedit", "edit", "Editor")}${btn("mobilepreview", "eye", "Preview")}
      </div>
      <div class="workarea">
        <section class="editpane" aria-label="Editor">
          <div class="panelcap">
            <span class="eyebrow"
              >${t(design ? "Design" : "Content editor")}</span
            ><span class="step"
              >${design ? t("Template") : t("Section") + " " + (selected === "personal" ? 1 : r.sections.findIndex((s) => s.id === selected) + 2) + " / " + (r.sections.length + 1)}</span
            >
          </div>
          <div class="editcard" id="editor"></div>
        </section>
        <section class="previewpane">
          <div class="previewbar">
            <div class="previewtitle">
              <span class="live-dot"></span>${t("Live preview")}
            </div>
            <div class="zoomtools">
              ${btn("zoomout", "minus", "Zoom out", "iconbtn", true)}<span
                id="zoomlabel"
              ></span
              >${btn("zoomin", "plus", "Zoom in", "iconbtn", true)}<span
                class="vline"
              ></span
              >${btn("fullscreen", "expand", "Fullscreen preview", "iconbtn", true)}
            </div>
          </div>
          <div class="canvas">
            <div class="sheetwrap" id="sheetwrap"></div>
            <div class="paperfoot">
              <span>${i("file")} ${r.design.page}</span><span id="pages"></span>
            </div>
          </div>
          <div class="previewfoot">
            <span
              >${i("template")} ${t("Template")}
              <b>${h(r.design.template)}</b></span
            >${btn("design", "sliders", "Customize", "textbtn")}
          </div>
        </section>
      </div>
    </main>`;
}
