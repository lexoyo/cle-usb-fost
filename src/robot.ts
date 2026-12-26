import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve, dirname, relative, isAbsolute } from "node:path";
import { Text } from "@earendil-works/pi-tui";

const JEUX = process.cwd();
const RACINE = dirname(JEUX);
const MOTEUR = join(RACINE, "moteur");
const ETAT = join(MOTEUR, "etat.json");
const DEBUT = "MEMOIRE RESTAUREE";
const lire = (f: string) => readFileSync(f, "utf8").replace(/\r/g, "");

// Chaque lettre recule dans l'alphabet, selon les lettres du mot-clé
function dechiffrer(texte: string, cle: string) {
  let i = 0;
  return texte.replace(/[A-Za-z]/g, (c) => {
    const base = c < "a" ? 65 : 97;
    const recul = cle.charCodeAt(i++ % cle.length) - 65;
    return String.fromCharCode(((c.charCodeAt(0) - base - recul + 26) % 26) + base);
  });
}
const majuscules = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

function chercherCle(message: string, chiffre: string) {
  const m = majuscules(message);
  const essais: string[] = m.match(/[A-Z]{3,12}/g) ?? [];
  const epele = m.match(/\b[A-Z](?:[^A-Z0-9]+[A-Z]\b){2,11}/g) ?? [];
  essais.push(...epele.map((e) => e.replace(/[^A-Z]/g, "")));
  const colle = m.replace(/[^A-Z]/g, "");
  if (colle.length >= 3 && colle.length <= 12) essais.push(colle);
  return essais.find((c) => dechiffrer(chiffre.slice(0, 40), c).startsWith(DEBUT));
}

// Des lettres données seules : "F", "c'est F", "lettre 1 : f", "O et S", "OS"
function lettresDonnees(message: string) {
  const court = message.trim().replace(/[\s"'«».,!?+-]|\bet\b/gi, "");
  const t = new Set<string>();
  if (/^(f|o|s|t|os|so|fos)$/i.test(court)) for (const c of court.toUpperCase()) t.add(c);
  for (const m of message.matchAll(/(?<![\p{L}\d'’])([FOST]|OS)(?![\p{L}\d'’])/gu)) for (const c of m[1]) t.add(c);
  for (const m of message.matchAll(/(?<![\p{L}\d])(?:lettre|c['’]est|trouv[ée]+|un|une|le|la|et)\s+(?:\d\s*)?[:=]?\s*["'«]?\s*([fost])(?![\p{L}\d'’])/giu)) t.add(m[1].toUpperCase());
  return [...t];
}

// "salut moi c'est Léa !" donne Léa
function prenom(message: string) {
  const t = message.replace(/[!?.,;:"«»()\d]/g, " ").replace(/(?<![\p{L}])(salut|coucou|bonjour|hello|yo|hey|bah|ben|euh|moi|je suis|mon prénom|mon nom|et toi|je m['’ ]?appell?e|j['’]?m['’ ]?appell?e|c['’ ]?est|enchanté|oui|non)(?![\p{L}])/giu, " ").trim();
  if (!t || message.includes("?") && !/appel|c['’ ]?est/i.test(message) || t.split(/\s+/).length > 2 || t.length > 24) return;
  return t.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase());
}

const TETE_ENDORMIE = ["   _______", "  | x   o |   nom     : ? ? ?", "  |  ~~~  |   memoire : ", "  |_______|   humeur  : "];
const TETE_REVEILLEE = ["   ___i___", "  | O   O |   nom     : FOST", "  |  \\_/  |   memoire : 100 %", "  |_______|   humeur  : "];

export default function (pi: any) {
  const etat = Object.assign({ lancements: 0, vus: [], lettres: [], niveaux: {}, bloque: 0, cle: "", joueur: "", demandes: 0 }, existsSync(ETAT) ? JSON.parse(lire(ETAT)) : {});
  const sauver = () => writeFileSync(ETAT, JSON.stringify(etat));
  const R = JSON.parse(lire(join(MOTEUR, "repliques.json")));
  const chiffre = lire(join(RACINE, "memoire.txt"));
  const endormi = lire(join(MOTEUR, "endormi.md"));
  const securite = lire(join(MOTEUR, "securite.md"));
  const aOuvrir = new Set<string>();
  let eveille = "";
  let relance = false;
  let aEcrit = false;

  // Les répliques écrites d'avance s'affichent comme celles du robot
  pi.registerMessageRenderer("robot", (m: any, o: any, th: any) => new Text(th.fg(etat.cle ? "success" : "text", m.content), o.outputPad ?? 1, 0));
  pi.registerMessageRenderer("joueur", (m: any, o: any, th: any) => new Text(th.fg("accent", "> " + m.content), o.outputPad ?? 1, 0));
  const nommer = (t: string) => t.replace(/\{nom\}/g, etat.joueur || "mon pote").replace(/\{NOM\}/g, (etat.joueur || "mon pote").toUpperCase());
  const dire = (texte: string) => pi.sendMessage({ customType: "robot", content: nommer(texte), display: true }, { triggerTurn: false });
  const souffler = (texte: string) => pi.sendMessage({ customType: "scene", content: texte, display: false }, { triggerTurn: true });

  const decor = (ctx: any) => {
    if (!ctx.hasUI) return;
    ctx.ui.setTitle(etat.cle ? "F O S T" : "? ? ?");
    const pct = [3, 25, 40, 55, 75][etat.lettres.length];
    const humeur = R.humeurs[etat.cle ? 1 : 0];
    const tete = (etat.cle ? TETE_REVEILLEE : TETE_ENDORMIE).map((l) => (l.endsWith("memoire : ") ? l + pct + " %" : l.endsWith("humeur  : ") ? l + humeur : l));
    const pied = etat.cle ? " Ecris ton idee de jeu, ou \"idees\". Tes jeux sont dans le dossier jeux" : " Ecris au robot, puis Entree. Bloque ? Ecris \"indice\"";
    ctx.ui.setHeader((_t: any, th: any) => ({ render: (w: number) => ["", ...tete.map((l) => th.fg(etat.cle ? "success" : "warning", l.slice(0, w))), ""], invalidate() {} }));
    ctx.ui.setFooter((_t: any, th: any) => ({ render: (w: number) => [th.fg("dim", pied.slice(0, w))], invalidate() {} }));
  };

  // Le fichier déchiffré apporte la personnalité, le gros modèle et sa clé
  async function reveiller(ctx: any) {
    const [texte, circuits] = dechiffrer(chiffre, etat.cle).split("=== CIRCUITS ===");
    const val = (n: string) => circuits.match(new RegExp("^" + n + " : (.+)$", "m"))![1].trim();
    eveille = nommer(texte);
    writeFileSync(join(RACINE, "memoire-dechiffree.txt"), eveille.replace(/\n/g, "\r\n"));
    pi.registerProvider("memoire", {
      baseUrl: val("adresse"), apiKey: val("cle"), api: "openai-completions",
      models: [{ id: val("modele"), name: "FOST", reasoning: true, input: ["text"], contextWindow: 100000, maxTokens: 16000,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, compat: JSON.parse(val("compat")) }],
    });
    const modele = ctx.modelRegistry.find("memoire", val("modele"));
    if (!modele || !(await pi.setModel(modele))) ctx.ui.notify("Le gros cerveau ne repond pas", "error");
    pi.setThinkingLevel(val("reflexion"));
    pi.setActiveTools(["read", "write", "edit"]);
  }

  async function animation(ctx: any) {
    if (!ctx.hasUI) return;
    const extrait = chiffre.split("\n").slice(0, 6).map((l) => l.slice(0, 90)).join("\n");
    const clair = dechiffrer(chiffre, etat.cle).split("\n").slice(0, 6).map((l) => l.slice(0, 90)).join("\n");
    for (let p = 0; p <= 30; p++) {
      const n = Math.floor((clair.length * p) / 30);
      ctx.ui.setWidget("memoire", ["DECHIFFREMENT DE LA MEMOIRE... " + Math.round((p / 30) * 100) + " %", ...(clair.slice(0, n) + extrait.slice(n)).split("\n")]);
      await new Promise((r) => setTimeout(r, 120));
    }
    await new Promise((r) => setTimeout(r, 1200));
    ctx.ui.setWidget("memoire", undefined);
  }

  const but = () => (!etat.lettres.includes("F") ? "photo" : !etat.lettres.includes("O") || !etat.lettres.includes("S") ? "bip" : !etat.lettres.includes("T") ? "jeu" : "nom");
  function indice() {
    const liste = R.indices[but()];
    const n = etat.niveaux[but()] ?? 0;
    etat.niveaux[but()] = Math.min(n + 1, liste.length - 1);
    etat.bloque = 0;
    return liste[n];
  }

  // Décide si le message fait avancer l'histoire. Sinon, c'est l'IA qui répond
  function histoire(texte: string): string | undefined {
    const t = majuscules(texte);
    const nouvelles = lettresDonnees(texte).filter((l) => !etat.lettres.includes(l));
    if (nouvelles.length) {
      etat.lettres.push(...nouvelles);
      etat.bloque = 0;
      const os = etat.lettres.includes("O") && etat.lettres.includes("S");
      const cle = nouvelles.every((l) => "OS".includes(l)) && os ? "trouve_OS" : "trouve_" + nouvelles[0];
      const debut = nouvelles.length === 1 || cle === "trouve_OS" ? R[cle] : R.plusieurs;
      return debut + (etat.lettres.length === 4 ? "\n\n" + R.nom : nouvelles[0] === "T" ? "\n\n" + R.reste : "");
    }
    if (/\bINDICE|\bAIDE|BLOQUE|COMPREND|CAPTE RIEN|JE SAIS PAS|JSP\b|CHAIS PAS|TROUVE PAS|VOIS PAS|Y ARRIVE PAS|COMMENT (ON|JE|FAIRE)/.test(t)) return indice();
    if (etat.lettres.length === 4 && /^[A-Z]{3,6}[ .!]*$/.test(t.trim()) && !/^(OUI|NON|QUOI|HEIN|AIDE|SALUT|MERCI)/.test(t.trim())) return R.nom_rate;
    const sujets: [string, RegExp][] = [
      ["photo", /VACANCES|PHOTO|IMAGE|\bPNG\b/], ["jeu", /IMPOSSIBLE|MINI.?JEU|\bJEU\b/],
      ["bip", /BIP|BINAIRE|\b0 ET\b|[01]{8}/], ["decodeur", /DECODEUR/], ["memoire", /MEMOIRE\.?TXT|MEMOIRE/],
    ];
    const neufs = sujets.filter(([s, r]) => r.test(t) && !etat.vus.includes(s)).map(([s]) => s);
    if (neufs.length) {
      // S'il liste tout le dossier, on part de ce qui sert maintenant
      const choix = neufs.includes(but()) ? but() : neufs[0];
      etat.vus.push(choix);
      etat.bloque = 0;
      return R[choix];
    }
    if (++etat.bloque >= 4) return indice();
  }

  pi.on("session_start", async (_e: any, ctx: any) => {
    etat.lancements++;
    if (etat.cle) await reveiller(ctx);
    else pi.setActiveTools([]);
    sauver();
    decor(ctx);
    if (!ctx.hasUI) return;
    dire(etat.cle ? R.retour_eveille : etat.lancements === 1 ? R.intro : etat.joueur ? R.retour + "\n\n" + indice() : R.intro);
    sauver();
  });

  pi.on("input", async (event: any, ctx: any) => {
    if (event.source === "extension") return { action: "continue" };
    relance = aEcrit = false;
    const montrer = (texte: string) => {
      pi.sendMessage({ customType: "joueur", content: event.text, display: true }, { triggerTurn: false });
      dire(texte);
      sauver();
      return { action: "handled" };
    };
    if (/envie de (mourir|vivre)|me tuer|suicid|me faire du mal|veux mourir/i.test(event.text)) return montrer(R.alerte);
    if (etat.cle) return { action: "continue" };
    const cle = chercherCle(event.text, chiffre);
    if (cle) {
      etat.cle = cle;
      await animation(ctx);
      await reveiller(ctx);
      decor(ctx);
      return montrer(R.reveil);
    }
    if (!etat.joueur && !etat.lettres.length) {
      const p = prenom(event.text);
      if (!p && etat.demandes++ < 1) return montrer(R.redemande_nom);
      etat.joueur = p ?? "mon pote";
      return montrer(R.enchante);
    }
    const replique = histoire(event.text);
    decor(ctx);
    sauver();
    return replique ? montrer(replique) : { action: "continue" };
  });

  pi.on("before_agent_start", async (_e: any, ctx: any) => {
    if (ctx.hasUI) ctx.ui.setWorkingMessage(etat.cle ? "FOST bricole..." : "bzzt...");
    if (etat.cle) return { systemPrompt: eveille + "\n" + securite };
    const su = etat.vus.map((v: string) => "- " + R[v].replace(/\n+/g, " "));
    const l = etat.lettres.length ? "- Il a trouvé " + etat.lettres.length + " lettre(s) sur 4 : " + etat.lettres.join(", ") : "";
    return { systemPrompt: endormi + "\n# Ce dont tu te souviens\n" + ([...su, l].filter(Boolean).join("\n") || "- Rien du tout. Demande-lui ce qu'il voit sur la clé USB.") + "\n\n" + securite };
  });

  // Il peut lire et écrire sur toute la clé USB, jamais ailleurs. Son moteur est en lecture seule, pour ne pas se casser
  const dans = (dossier: string, f: string) => { const r = relative(dossier, f); return !r.startsWith("..") && !isAbsolute(r); };
  pi.on("tool_call", async (event: any) => {
    const p = event.input?.path;
    if (!["read", "write", "edit"].includes(event.toolName) || typeof p !== "string") return { block: true, reason: "Interdit" };
    // "jeux/truc.html" désigne le dossier courant, pas un sous-dossier
    event.input.path = p.replace(/^(\.[\\/])?jeux[\\/]/, "");
    const cible = resolve(JEUX, event.input.path);
    if (!dans(RACINE, cible)) return { block: true, reason: "Interdit : tu ne peux toucher qu'aux fichiers de la cle USB. Le dossier courant est jeux, la racine de la cle est .." };
    if (event.toolName !== "read") {
      if (dans(MOTEUR, cible)) return { block: true, reason: "Interdit : le dossier moteur te fait fonctionner, n'y ecris pas" };
      aEcrit = true;
      if (/\.html?$/i.test(cible)) aOuvrir.add(cible);
    }
  });
  pi.on("user_bash", () => ({ result: { output: "Pas de commandes ici, parle-moi plutot !", exitCode: 0, cancelled: false, truncated: false } }));

  pi.on("agent_settled", async (_e: any, ctx: any) => {
    decor(ctx);
    if (!etat.cle) return;
    const dernier = ctx.sessionManager.getBranch().filter((e: any) => e.type === "message" && e.message.role === "assistant").pop()?.message;
    const dit = (dernier?.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join(" ");
    // S'il a collé le jeu dans la conversation au lieu de l'enregistrer, on l'enregistre pour lui
    const colle = dit.match(/```html\s*([\s\S]*?)```/i)?.[1];
    if (!aEcrit && colle && /<\/html>/i.test(colle)) {
      const nom = dit.match(/([\w-]+)\.html/)?.[1] ?? "jeu";
      let f = join(JEUX, nom + ".html");
      for (let n = 2; existsSync(f); n++) f = join(JEUX, nom + "-" + n + ".html");
      writeFileSync(f, colle);
      aEcrit = true;
      aOuvrir.add(f);
    }
    // S'il a promis un jeu sans l'écrire, on le lui rappelle une fois
    if (!aEcrit && !relance && (/toolcode|tool_call|\.html|bouge pas|j'te (code|fais|prépare)|je (te )?(prépare|fabrique|code)/i.test(dit) || !dit.trim())) {
      relance = true;
      souffler("[Scene : tu as annoncé un jeu mais tu n'as rien écrit. Appelle l'outil write maintenant avec le fichier complet.]");
      return;
    }
    const liste = [...aOuvrir].filter((f) => existsSync(f));
    aOuvrir.clear();
    if (process.platform === "win32") for (const f of liste) await pi.exec("explorer.exe", [f], { timeout: 8000 }).catch(() => {});
  });
}
