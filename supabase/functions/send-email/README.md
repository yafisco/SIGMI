# Edge Function send-email

Cette Edge Function est utilisée pour envoyer des emails depuis SIGMI.

## Configuration

### 1. Créer un compte Resend

1. Allez sur https://resend.com
2. Créez un compte gratuit
3. Récupérez votre clé API

### 2. Configurer la clé API dans Supabase

1. Allez dans Supabase Dashboard → Edge Functions
2. Cliquez sur "Settings" (icône d'engrenage)
3. Dans "Environment Variables", ajoutez :
   - Nom : `RESEND_API_KEY`
   - Valeur : votre clé API Resend (ex: `re_xxxxxxxxxxxx`)

### 3. Déployer l'Edge Function

```bash
cd supabase/functions/send-email
supabase functions deploy send-email
```

Ou via le dashboard Supabase :
1. Allez dans Edge Functions
2. Cliquez sur "New Function"
3. Nom : `send-email`
4. Copiez le contenu de `index.ts`
5. Cliquez sur "Deploy"

### 4. Vérifier le déploiement

Testez l'envoi d'email depuis l'application SIGMI :
1. Allez sur `/commercial/demandes-agrement`
2. Cliquez sur "Email" pour une demande
3. Entrez votre email
4. Cliquez sur "Envoyer"

Si tout est configuré correctement, vous recevrez l'email.

## Variables d'environnement requises

- `RESEND_API_KEY` : Clé API Resend pour l'envoi d'emails

## Alternative : Utiliser un autre service

Si vous préférez utiliser un autre service (SendGrid, Mailgun, etc.), modifiez le fichier `index.ts` et remplacez l'intégration Resend par votre service préféré.
