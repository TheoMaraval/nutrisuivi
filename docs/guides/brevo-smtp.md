# Brancher Brevo pour les emails de NutriSuivi

L'inscription est ouverte à tous et l'adresse email doit être confirmée. Le serveur d'email par défaut de Supabase n'écrit qu'aux membres de l'équipe du projet, avec une limite d'environ 2 emails par heure : sans serveur d'envoi externe, une personne extérieure ne reçoit jamais son lien. Brevo est gratuit jusqu'à 300 emails par jour.

Tu fais ces étapes toi-même : elles demandent tes identifiants. La clé SMTP ne va que dans le tableau de bord Supabase : ni dans `.env.local`, ni dans le dépôt, ni dans le chat. L'app ne l'utilise jamais, c'est Supabase qui envoie les emails.

## 1. Compte Brevo et expéditeur

1. Crée un compte sur [brevo.com](https://www.brevo.com) (offre gratuite).
2. **Expéditeur** : menu **Senders, Domains & Dedicated IPs › Senders › Add a sender**.
   - Nom : `NutriSuivi`.
   - Email : une adresse que tu contrôles. Brevo envoie un code de vérification.
   - Si tu as un nom de domaine, préfère **Domains › Add a domain** et ajoute les enregistrements DNS (SPF, DKIM, DMARC) qu'il indique : les emails arrivent bien mieux qu'avec une adresse Gmail ou Hotmail comme expéditeur.
3. **Suivi des clics** : sur l'offre gratuite, Brevo ne permet pas de le couper (seulement sur demande, en offre Enterprise). Les liens passent par une redirection Brevo, puis arrivent dans l'app (`{{ .RedirectTo }}?token_hash=…&type=…`) : elle les déplace vers l'écran `#/lien`, où un clic appelle `verifyOtp`. Cela fonctionne. Si un lien de confirmation arrive cassé, vérifie-le dans **Transactionnel › Email › Logs**.
4. **Expéditeur Gmail ou Hotmail** : Brevo affiche un avertissement DKIM/DMARC, car ces domaines ne l'autorisent pas à signer en leur nom. Ça suffit pour tester, mais les emails risquent de finir en spam. La vraie solution est un nom de domaine à toi (voir le point 2).

## 2. Identifiants SMTP

Menu **Transactionnel › Email › Temps réel**, onglet **Paramètres SMTP** (ou **Paramètres › SMTP et API**) :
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
5. Les modèles envoient `{{ .RedirectTo }}?token_hash=…` : l'app valide le lien seulement après un clic, ce qui empêche les analyseurs de liens des messageries (Microsoft Safe Links) de le consommer. `RedirectTo` vaut l'adresse de l'app d'où l'email a été demandé, si elle figure dans **Authentication › URL Configuration › Redirect URLs** ; sinon la Site URL.

## 4. Vérifier

1. Lance l'app (`npm run dev`) et crée un compte avec une adresse qui n'est pas membre de l'équipe Supabase.
2. L'email arrive en français, avec le bouton « Confirmer mon adresse ».
3. Le lien ouvre l'écran « Confirme ton adresse » ; le bouton « Confirmer mon adresse » ouvre l'app connectée, sur « Tes objectifs ». Le lien marche dans n'importe quel navigateur, mais une seule fois.

Si l'email n'arrive pas : regarde les spams, puis **Brevo › Transactional › Logs** et les logs d'authentification de Supabase.
