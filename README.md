# ChatGPT Office Add-in – Pack Cloud (Epsi19)

Base URL GitHub Pages:
https://epsi19.github.io/office-gpt-addon-pro

## Déploiement
1) Pousse tout le dossier `word-excel/web` et `outlook/web` dans le repo GitHub `office-gpt-addon-pro` (branche `main`).
2) Active GitHub Pages (Settings → Pages → Branch: `main` root). L'URL sera https://epsi19.github.io/office-gpt-addon-pro/
3) Les manifests fournis pointent déjà vers cette URL. Tu peux les uploader dans **Microsoft 365 Admin** :
   - Paramètres → Applications intégrées → Télécharger un complément personnalisé
   - Uploade `word-excel/manifest.xml` puis `outlook/manifest.xml`
4) Assigne le complément (toi ou l’organisation).

## Notes
- Clé API stockée localement (localStorage). Aucun tracking.
- OpenAI/Azure configurables dans le panneau.
- FR/NL (Belgique) presets inclus.

_Généré le 2025-08-14._
