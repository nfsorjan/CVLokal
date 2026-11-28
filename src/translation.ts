import { schema, type Resume } from "./domain";
import { h, modal, btn, $, close, notify } from "./ui";
import { t } from "./locale";
export interface TranslationProvider {
  translate(
    text: string[],
    from: string,
    to: string,
    signal: AbortSignal,
  ): Promise<string[]>;
}
export function libreProvider(address: string): TranslationProvider {
  const url = new URL(address);
  if (
    url.username ||
    url.password ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["127.0.0.1", "localhost"].includes(url.hostname))
    )
  )
    throw Error("Use HTTPS or a localhost endpoint.");
  return {
    async translate(text, from, to, signal) {
      const res = await fetch(url, {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: text,
          source: from,
          target: to,
          format: "text",
        }),
        signal,
      });
      if (!res.ok) throw Error("Translation service returned an error.");
      const data = await res.json();
      if (
        !Array.isArray(data.translatedText) ||
        data.translatedText.length !== text.length ||
        data.translatedText.some(
          (x: unknown) => typeof x !== "string" || x.length > 30000,
        )
      )
        throw Error("Unexpected translation response.");
      return data.translatedText;
    },
  };
}
export function variantEditor(original: Resume, finish: (r: Resume) => void) {
  const copy = structuredClone(original);
  const fields: { label: string; value: string; set: (s: string) => void }[] =
    [];
  function add(label: string, value: string, set: (s: string) => void) {
    if (value) fields.push({ label, value, set });
  }
  add(
    "Professional title",
    copy.personal.headline,
    (x) => (copy.personal.headline = x),
  );
  copy.sections.forEach((s) =>
    s.entries.forEach((e) => {
      if (s.kind === "Experience" || s.kind === "Volunteering")
        add(s.name, e.title, (x) => (e.title = x));
      add(s.name, e.details, (x) => (e.details = x));
    }),
  );
  modal(
    "Language variants",
    `<label class="field">${t("Resume language")}<select id="target">${[
      "en",
      "de",
      "cs",
    ]
      .filter((x) => x !== original.language)
      .map((x) => "<option>" + x + "</option>")
      .join("")}</select></label>
      <p>${t("Review each field before saving a separate language version.")}</p>
      <label class="field">${t("Select fields")}<select id="scope">
      <option value="">${t("Choose individually")}</option>
      <option value="*">${t("All eligible fields")}</option>${[...new Set(fields.map((f) => f.label))].map((l) => '<option value="' + h(l) + '">' + h(t(l)) + "</option>").join("")}</select></label>${fields
        .map(
          (f, n) => `<div class="translation">
      <label><input type="checkbox" data-send="${n}"> ${h(t(f.label))}</label>
      <div class="fields">
      <p>${h(f.value)}</p><textarea aria-label="Translation ${n + 1}" data-trans="${n}">${h(f.value)}</textarea></div></div>`,
        )
        .join("")}<details>
      <summary>LibreTranslate</summary>
      <p>${t("Selected original fields will leave this device. Review the text and endpoint before sending.")}</p>
      <label class="field">${t("Translation endpoint")}<input id="endpoint" type="url" placeholder="http://localhost:5000/translate"></label>
      <button id="send" class="smallbtn">${t("Send selected fields")}</button></details>
      <div class="actions">
      <button id="apply" class="primary">${t("Save")}</button>${btn("close", "x", "Cancel", "smallbtn")}</div>`,
  );
  $("#scope").onchange = (e) => {
    const group = (e.target as HTMLSelectElement).value;
    document
      .querySelectorAll<HTMLInputElement>("[data-send]")
      .forEach(
        (box) =>
          (box.checked =
            group === "*" || group === fields[Number(box.dataset.send)].label),
      );
  };
  const controller = new AbortController();
  $("#modal").addEventListener("close", () => controller.abort(), {
    once: true,
  });
  $("#send").onclick = async () => {
    const ids = [
      ...document.querySelectorAll<HTMLInputElement>("[data-send]:checked"),
    ].map((e) => Number(e.dataset.send));
    if (!ids.length) {
      notify("Select fields first.");
      return;
    }
    const endpoint = $<HTMLInputElement>("#endpoint").value;
    if (
      !confirm(
        "Send these fields to " +
          endpoint +
          "?\n\n" +
          ids.map((n) => fields[n].value).join("\n\n"),
      )
    )
      return;
    const b = $<HTMLButtonElement>("#send");
    b.disabled = true;
    try {
      const result = await libreProvider(endpoint).translate(
        ids.map((n) => fields[n].value),
        original.language,
        $<HTMLSelectElement>("#target").value,
        controller.signal,
      );
      result.forEach(
        (v, n) =>
          ($<HTMLTextAreaElement>('[data-trans="' + ids[n] + '"]').value = v),
      );
      notify("Machine translation requires human review.");
    } catch {
      if (!controller.signal.aborted)
        notify("Translation failed. Your original is preserved.");
    } finally {
      b.disabled = false;
    }
  };
  $("#apply").onclick = () => {
    fields.forEach((f, n) =>
      f.set($<HTMLTextAreaElement>('[data-trans="' + n + '"]').value),
    );
    copy.id = crypto.randomUUID();
    copy.parent = original.id;
    copy.sourceUpdated = original.updated;
    copy.language = $<HTMLSelectElement>("#target").value as Resume["language"];
    copy.title =
      original.title.slice(0, 495) + " · " + copy.language.toUpperCase();
    copy.created = copy.updated = new Date().toISOString();
    if (!schema.safeParse(copy).success) {
      notify("Shorten the translated fields before saving.");
      return;
    }
    close();
    finish(copy);
  };
}
