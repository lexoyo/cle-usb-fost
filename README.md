# FOST, le robot coincé dans une clé USB

Un cadeau pour un enfant d'environ 12 ans qui aime l'informatique et les jeux. Il branche la clé sur un PC Windows, double-clique sur `REVEILLE-MOI`, et un robot amnésique lui parle dans un terminal. En fouillant la clé, il retrouve les quatre lettres du nom du robot. Une fois réveillé, le robot fabrique avec lui les jeux vidéo qu'il veut.

**Attention, la suite et le code dévoilent les énigmes.**

## Comment ça marche

- Avant le réveil, un petit modèle (Gemma 3 4B) joue le robot. Les moments importants et les indices sont écrits d'avance dans `src/repliques.json`
- Les lettres : F dans la photo ouverte avec le Bloc-notes, O et S en binaire dans `bip-bip.txt`, T dans un jeu impossible à gagner sans modifier son code
- Le nom FOST déchiffre `memoire.txt` (chiffre de Vigenère), qui contient la personnalité du robot réveillé et l'accès au gros modèle (GLM 5.3)
- Le robot réveillé crée des jeux HTML dans le dossier `jeux`, et ils s'ouvrent dans le navigateur

Le robot est une extension de [pi](https://github.com/earendil-works/pi), dans `src/robot.ts`. Rien ne s'installe sur le PC.

## Fabriquer la clé

Il faut Linux, Python 3 avec Pillow, `curl`, `unzip` et une clé d'API [OpenRouter](https://openrouter.ai) (service payant et propriétaire).

```
./telecharger.sh
cp config.example.json config.json
python3 build.py config.json
```

Mets ta clé d'API dans `config.json` avant la dernière commande. Copie ensuite le contenu de `dist/CLE-USB` sur une clé USB en exFAT. Tu peux aussi envoyer ce dossier dans un zip, à extraire avant de jouer. Les solutions sont dans `dist/solutions.txt`, à ne pas mettre sur la clé.

## Choisir le caractère du robot

Dans `config.json`, `caractere` vaut `sms` (par défaut, les textes de `src`) ou le nom d'un dossier de `src/caracteres`, comme `raleur`. Un fichier de ce dossier remplace celui du même nom dans `src`. Pour un nouveau caractère, crée un dossier avec `endormi.md`, `voix.txt` et `repliques.json`.

## À savoir

- **La clé d'API est lisible sur la clé USB.** Crées-en une exprès, avec un plafond de dépense et une date de fin
- Ce que l'enfant écrit part sur Internet : préviens ses parents
- Le robot ne peut écrire que sur la clé USB, mais c'est une protection dans l'extension, pas un vrai bac à sable
- Testé sous Windows 11 (x64), pas sur ARM
- Le nom du robot est dans `build.py`, `src/robot.ts` et les textes de `src`. "Alex" est celui qui offre la clé, à remplacer par ton prénom

## Licence

GPL, version 3 ou ultérieure (`GPL-3.0-or-later`). Copyright 2026 Alex. Les programmes téléchargés par `telecharger.sh` gardent leurs propres licences.
