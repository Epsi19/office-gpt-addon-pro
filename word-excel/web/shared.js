
const $ = (sel) => document.querySelector(sel);

const prefs = {
  get(key, def=""){ try{ const v=localStorage.getItem(key); return (v===null||v===undefined)?def:v; }catch(e){ return def; } },
  set(key, val){ localStorage.setItem(key, val); },
  del(key){ localStorage.removeItem(key); }
};

function loadCommonSettings() {
  $("#provider").value = prefs.get("gpt_provider","openai");
  $("#apiBase").value = prefs.get("gpt_api_base", "https://api.openai.com/v1");
  $("#apiKey").value = prefs.get("gpt_api_key","");
  $("#model").value = prefs.get("gpt_model","gpt-4o-mini");
  $("#azureApiVersion").value = prefs.get("gpt_azure_apiversion","2024-06-01");
  $("#streaming").checked = prefs.get("gpt_stream","1")==="1";
  if (document.getElementById("signatureHtml")) {
    $("#signatureHtml").value = prefs.get("gpt_signature_html", defaultSignature());
  }
}

function saveCommonSettings() {
  prefs.set("gpt_provider", $("#provider").value.trim());
  prefs.set("gpt_api_base", $("#apiBase").value.trim());
  prefs.set("gpt_api_key", $("#apiKey").value.trim());
  prefs.set("gpt_model", $("#model").value.trim());
  prefs.set("gpt_azure_apiversion", $("#azureApiVersion").value.trim());
  prefs.set("gpt_stream", $("#streaming").checked ? "1" : "0");
  if (document.getElementById("signatureHtml")) {
    prefs.set("gpt_signature_html", $("#signatureHtml").value);
  }
}

function defaultSignature(){
  return `
<table role="presentation" cellpadding="0" cellspacing="0" style="font-family:Segoe UI,Arial,sans-serif;color:#222">
  <tr>
    <td style="padding-right:12px;vertical-align:top">
      <img src="https://via.placeholder.com/80x80.png?text=Fox" width="80" height="80" alt="Fox Express" style="display:block;border-radius:8px;border:1px solid #eee">
    </td>
    <td style="vertical-align:top">
      <div style="font-size:15px;font-weight:600;line-height:1.2">Laurent Davies</div>
      <div style="font-size:13px;color:#666;line-height:1.2">Transport Manager</div>
      <div style="height:8px"></div>
      <div style="font-size:12px;line-height:1.4">
        Fox Express — 39, Avenue Bischoffsheim, 1000 Bruxelles<br>
        TVA: BE0723848543 • +32 (0)2 000 00 00 • <a href="mailto:accounting@fox-express.be">accounting@fox-express.be</a>
      </div>
    </td>
  </tr>
</table>
`.trim();
}

async function callModel(prompt, {onToken}={}){
  const provider = $("#provider").value;
  const base = ($("#apiBase").value || "https://api.openai.com/v1").replace(/\/+$/,"");
  const key = $("#apiKey").value.trim();
  const model = $("#model").value.trim();
  const useStream = $("#streaming").checked;
  const azureApiVersion = $("#azureApiVersion").value.trim();

  if (!key) throw new Error("Veuillez saisir votre clé API.");

  let url = base + "/chat/completions";
  let headers = {"Content-Type":"application/json","Authorization":"Bearer "+key};
  let body = {
    model,
    messages: [
      {role:"system", content:"Tu es un assistant bilingue FR/NL (Belgique), précis, professionnel et concis. Quand on demande du NL, utilise des tournures naturelles flamandes."},
      {role:"user", content: prompt}
    ],
    stream: !!useStream
  };

  if (provider === "azure") {
    url = base + "/chat/completions?api-version=" + encodeURIComponent(azureApiVersion || "2024-06-01");
    headers = {"Content-Type":"application/json","api-key": key};
  }

  const resp = await fetch(url, { method:"POST", headers, body: JSON.stringify(body) });
  if (!resp.ok) {
    const t = await resp.text();
    throw new Error("Erreur API (" + resp.status + "): " + t);
  }

  if (!useStream) {
    const data = await resp.json();
    return data.choices?.[0]?.message?.content || "";
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let acc = "";
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, {stream:true});
    const lines = chunk.split(/\r?\n/).filter(l => l.trim().startsWith("data:"));
    for (const l of lines) {
      const data = l.replace(/^data:\s*/,"").trim();
      if (data === "[DONE]") continue;
      try {
        const j = JSON.parse(data);
        const delta = j.choices?.[0]?.delta?.content || "";
        if (delta) {
          acc += delta;
          if (onToken) onToken(delta, acc);
        }
      } catch(e){}
    }
  }
  return acc;
}

const PRESETS = {
  FR_POLI: "Rédige une réponse polie et professionnelle en français. Sois synthétique et clair. Adapte le ton à un client corporate.",
  FR_RESUME: "Résume ce contenu en français en points clairs et actionnables (5 à 8 puces).",
  NL_BE: "Traduire ce texte en néerlandais (Belgique), avec un style naturel et fluide, sans calques du français.",
  JURIDIQUE_BE: "Réécris ce texte en style juridique belge, précis, objectif, sans emphase. Corrige la terminologie le cas échéant.",
  GRAMMAIRE_FR: "Corrige grammaire, orthographe et ponctuation en français, sans changer le sens. Retourne uniquement le texte corrigé.",
  EMAIL_SIG: "Rédige une réponse professionnelle en français et insère la signature fournie après le message, en HTML simple compatible Outlook."
};

function fillPromptFromPreset(id){
  const ta = $("#prompt");
  ta.value = PRESETS[id] + (ta.value?.trim() ? "\\n\\n---\\n" + ta.value.trim() : "");
}

function mergeWithSignature(text){
  const sigEl = document.getElementById("signatureHtml");
  const sig = sigEl ? (sigEl.value || defaultSignature()) : defaultSignature();
  return `
<div style="font-family:Segoe UI,Arial,sans-serif;white-space:pre-wrap">${text}</div>
<div style="height:12px"></div>
${sig}`.trim();
}
