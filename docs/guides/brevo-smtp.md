# Brancher Brevo pour les emails de NutriSuivi

L'inscription est ouverte à tous et l'adresse email doit être confirmée. Le serveur d'email par défaut de Supabase n'écrit qu'aux membres de l'équipe du projet, avec une limite d'environ 2 emails par heure : sans serveur d'envoi externe, une personne extérieure ne reçoit jamais son lien. Brevo est gratuit jusqu'à 300 emails par jour.

Tu fais ces étapes toi-même : elles demandent tes identifiants. Ne colle jamais la clé SMTP dans le chat ni dans le dépôt.

## 1. Compte Brevo et expéditeur

1. Crée un compte sur [brevo.com](https://www.brevo.com) (offre gratuite).
2. **Expéditeur** : menu **Senders, Domains & Dedicated IPs › Senders › Add a sender**.
   - Nom : `NutriSuivi`.
   - Email : une adresse que tu contrôles. Brevo envoie un code de vérification.
   - Si tu as un nom de domaine, préfère **Domains › Add a domain** et ajoute les enregistrements DNS (SPF, DKIM, DMARC) qu'il indique : les emails arrivent bien mieux qu'avec une adresse Gmail ou Hotmail comme expéditeur.
3. **Suivi des clics désactivé** : **Transactional › Settings › Tracking**, décoche le suivi des clics. Sinon Brevo réécrit les liens et casse les liens de confirmation.

## 2. Identifiants SMTP

Menu **SMTP & API › SMTP** :
- **Serveur** : `smtp-relay.brevo.com`
- **Port** : `587`
- **Identifiant** : l'adresse de connexion SMTP affichée (de la forme `xxxx@smtp-brevo.com`)
- **Mot de passe** : clique **Generate a new SMTP key**, nomme-la `supabase-nutrisuivi`, copie-la. Elle ne s'affiche qu'une fois.

## 3. Dans Supabase (projet `nutrisuivi`)

1. **Authentication › Emails › SMTP Settings** : active **Enable custom SMTP**, puis remplis :
   - Sender email : l'adresse vérifiée à l'étape 1
   - Sender name : `NutriSuivi`
   - Host `smtp-relay.brevo.com`, Port `587`, Username et Password de l'étape 2
2. **Authentication › Emails › Templates** :
   - **Confirm signup** : sujet « Confirme ton adresse email pour NutriSuivi », corps = contenu de `supabase/templates/confirmation.html`.
   - **Reset password** : sujet « Ton lien pour changer de mot de passe NutriSuivi », corps = contenu de `supabase/templates/recovery.html`.
3. **Authentication › Sign In / Providers › Email** : **Confirm email** reste coché.
4. **Authentication › Rate Limits** : la limite d'emails par heure passe à 30 avec un SMTP personnalisé. C'est suffisant pour commencer.

## 4. Vérifier

1. Lance l'app (`npm run dev`) et crée un compte avec une adresse qui n'est pas membre de l'équipe Supabase.
2. L'email arrive en français, avec le bouton « Confirmer mon adresse ».
3. Le lien ouvre l'app connectée, sur « Tes objectifs ».

Si l'email n'arrive pas : regarde les spams, puis **Brevo › Transactional › Logs** et les logs d'authentification de Supabase.
