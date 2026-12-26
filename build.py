"""Usage : build.py config.json. Fabrique dist/CLE-USB. config : url, cle, petit, petit_compat, gros, gros_compat, reflexion, caractere (sms par défaut, ou un dossier de src/caracteres)"""
import os, sys, json, shutil, struct, zlib, zipfile, io
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__)); S = H + "/src"; O = H + "/dist/CLE-USB"; M = O + "/moteur"; D = H + "/dl"
c = json.load(open(sys.argv[1])); K = "FOST"
shutil.rmtree(H + "/dist", ignore_errors=True)
for d in ("/jeux", "/moteur/config/bin", "/moteur/sessions"): os.makedirs(O + d)
def w(p, t, nl="\r\n"): open(p, "w", encoding="utf-8", newline=nl).write(t)
# Un fichier du dossier du caractère remplace celui de src. sms, ce sont les textes de src
P = f"{S}/caracteres/{c.get('caractere', 'sms')}"
if c.get("caractere", "sms") != "sms" and not os.path.isdir(P): sys.exit("Caractère inconnu : " + c["caractere"])
def src(f): return f"{P}/{f}" if os.path.exists(f"{P}/{f}") else f"{S}/{f}"
rd = lambda f: open(src(f), encoding="utf-8").read()
def vig(t, s):
    o, i = [], 0
    for ch in t:
        if ch.isascii() and ch.isalpha():
            b = 65 if ch < "a" else 97; o.append(chr((ord(ch) - b + s * (ord(K[i % 4]) - 65)) % 26 + b)); i += 1
        else: o.append(ch)
    return "".join(o)
clair = rd("memoire-claire.txt").replace("{voix}", rd("voix.txt"))
# le titre de section reste lisible après déchiffrement, comme tout le reste
clair += f"\n=== CIRCUITS ===\nadresse : {c['url']}\nmodele : {c['gros']}\ncle : {c['cle']}\nreflexion : {c['reflexion']}\ncompat : {json.dumps(c['gros_compat'])}\n"
C = vig(clair, 1); assert vig(C, -1) == clair
w(O + "/memoire.txt", C)
b = lambda s: " ".join(f"{ord(x):08b}" for x in s)
w(O + "/bip-bip.txt", f"BIP BIP BIP\n\nLettres 2 et 3 :\n{b('OS')}\n\nLa suite est dans mon :\n{b('JEU')}\n\nBIP BIP\n")
w(O + "/decodeur.txt", "DECODEUR\n\n" + "\n".join(f"{chr(x)} = {x:08b}" for x in range(65, 91)) + "\n")
w(O + "/jeu-impossible.html", rd("jeu-impossible.html"))
# La photo : une vraie image PNG, avec un message lisible en tête du fichier
im = Image.new("RGB", (800, 600), "#7ec8e3"); d = ImageDraw.Draw(im)
d.ellipse((620, 40, 730, 150), fill="#ffd94a"); d.rectangle((0, 400, 800, 600), fill="#f0d79a"); d.rectangle((0, 330, 800, 405), fill="#2f8fbf")
d.rectangle((120, 230, 132, 470), fill="#8a5a2b"); [d.polygon([(126, 230), (126 + x, 230 + y), (126 + x * .5, 232 + y * 1.4)], fill="#3c9a4a") for x, y in ((-90, 10), (-60, -50), (0, -70), (70, -45), (95, 15))]
d.rectangle((300, 210, 500, 370), fill="#9aa5b1", outline="#3a4149", width=6); d.line((400, 210, 400, 165), fill="#3a4149", width=6); d.ellipse((388, 145, 412, 169), fill="#e2533f")
d.rectangle((322, 250, 392, 296), fill="#15171a"); d.rectangle((408, 250, 478, 296), fill="#15171a"); d.line((392, 265, 408, 265), fill="#15171a", width=6)
d.arc((350, 300, 450, 350), 10, 170, fill="#3a4149", width=6); d.rectangle((335, 370, 465, 490), fill="#7f8b98", outline="#3a4149", width=6)
[d.rectangle((335, y, 465, y + 14), fill="#e2533f") for y in (400, 430, 460)]
d.line((335, 400, 270, 450), fill="#3a4149", width=10); d.line((465, 400, 540, 340), fill="#3a4149", width=10); d.rectangle((345, 490, 375, 530), fill="#3a4149"); d.rectangle((425, 490, 455, 530), fill="#3a4149")
d.polygon([(522, 300), (566, 300), (556, 350), (532, 350)], fill="#ff9f43"); d.line((548, 300, 560, 270), fill="white", width=4)
buf = io.BytesIO(); im.save(buf, "PNG", optimize=True); png = buf.getvalue()
msg = ("\r\n\r\n\r\n========================================\r\n\r\n   BRAVO, TU SAIS LIRE COMME UN ROBOT !\r\n\r\n   LETTRE 1 :  F\r\n\r\n   LA SUITE EST DANS  bip-bip.txt\r\n\r\n========================================\r\n\r\n\r\n").encode()
data = b"Comment\0" + msg; ch = struct.pack(">I", len(data)) + b"tEXt" + data + struct.pack(">I", zlib.crc32(b"tEXt" + data))
png = png[:33] + ch + png[33:]; open(O + "/moi-en-vacances.png", "wb").write(png); Image.open(io.BytesIO(png)).load(); print("photo", len(png), "octets")
w(O + "/REVEILLE-MOI.bat", '''@echo off
chcp 65001 >nul
title ? ? ?
set "PI_CODING_AGENT_DIR=%~dp0moteur\\config"
set "PI_CODING_AGENT_SESSION_DIR=%~dp0moteur\\sessions"
set "PI_OFFLINE=1"
cd /d "%~dp0jeux"
"%~dp0moteur\\pi\\pi.exe" --continue --no-extensions --extension "%~dp0moteur\\robot.ts" --no-skills --no-context-files --no-prompt-templates --no-mcp --no-approve --provider robot --model "''' + c["petit"] + '''" --thinking off
if errorlevel 1 (
  echo.
  echo Oups, le robot a plante. Relance-le !
  pause
)
''')
w(O + "/LISEZ-MOI.txt", "\ufeff" + rd("lisez-moi.txt")); w(O + "/REMISE-A-ZERO.bat", rd("remise-a-zero.bat"))
os.makedirs(M + "/originaux")
for f in ("memoire.txt", "bip-bip.txt", "decodeur.txt", "jeu-impossible.html", "moi-en-vacances.png"): shutil.copy(f"{O}/{f}", M + "/originaux")
for f in ("robot.ts", "endormi.md", "securite.md", "repliques.json"): shutil.copy(src(f), M)
w(M + "/config/models.json", json.dumps({"providers": {"robot": {"baseUrl": c["url"], "api": "openai-completions", "apiKey": c["cle"], "models": [{"id": c["petit"], "name": "???", "reasoning": False, "contextWindow": 32000, "maxTokens": 200, "compat": c["petit_compat"]}]}}}, indent=1), "\n")
w(M + "/config/settings.json", json.dumps({"quietStartup": True, "hideThinkingBlock": True, "collapseChangelog": True, "fullscreenExitOutput": "resume-hint"}, indent=1), "\n")
for x in ("rg", "fd"): shutil.copy(f"{D}/{x}.exe", M + "/config/bin/")
zipfile.ZipFile(D + "/pi-windows-x64.zip").extractall(M + "/pi")
for x in ("docs", "examples"): shutil.rmtree(f"{M}/pi/{x}", ignore_errors=True)
w(H + "/dist/solutions.txt", "1. moi-en-vacances.png, ouvrir avec le Bloc-notes : F\n2. bip-bip.txt, traduire avec decodeur.txt : O et S, puis JEU\n3. jeu-impossible.html, ouvrir avec le Bloc-notes, changer 9999 en 5, enregistrer, jouer : T\n4. Écrire FOST au robot\n\nPour recommencer à zéro : REMISE-A-ZERO.bat\n")
