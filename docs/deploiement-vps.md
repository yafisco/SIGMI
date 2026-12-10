# Documentation de déploiement VPS - SIGMI

Ce document décrit comment déployer SIGMI sur un VPS OVH au lieu de Vercel.

## Infrastructure recommandée

### Configuration VPS
- **vCPU** : 2 vCPU minimum (4 recommandé pour production)
- **RAM** : 4 Go minimum (8 Go recommandé)
- **Stockage** : 50 Go SSD minimum
- **OS** : Ubuntu 22.04 LTS ou Debian 12
- **Fournisseur** : OVH (Public Cloud ou VPS)

### Pourquoi cette configuration ?
- SIGMI utilise Next.js 16 avec Turbopack qui consomme plus de mémoire
- Supabase et l'application sont hébergés séparément
- 4 Go RAM permet de gérer les pics de trafic sans swap excessif

## Installation du système

### 1. Mise à jour du système
```bash
sudo apt update && sudo apt upgrade -y
```

### 2. Installation de Node.js LTS
```bash
# Installer Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Vérifier les versions
node --version  # v20.x.x
npm --version   # 10.x.x
```

### 3. Installation de PM2 (gestion de processus)
```bash
sudo npm install -g pm2
```

### 4. Installation de Nginx (reverse proxy)
```bash
sudo apt install -y nginx
```

### 5. Installation de Git
```bash
sudo apt install -y git
```

## Configuration de l'application

### 1. Cloner le repository
```bash
cd /var/www
sudo git clone https://github.com/yafisco/SIGMI.git sigmi
cd sigmi
```

### 2. Installer les dépendances
```bash
npm install
```

### 3. Configuration des variables d'environnement
Créer le fichier `.env.production` :
```bash
cp .env.example .env.production
nano .env.production
```

Variables requises :
```env
NEXT_PUBLIC_SUPABASE_URL=votre_url_supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=votre_anon_key
SUPABASE_SERVICE_ROLE_KEY=votre_service_role_key
```

### 4. Build de l'application
```bash
npm run build
```

## Configuration PM2

### 1. Créer le fichier de configuration PM2
Créer `ecosystem.config.js` :
```javascript
module.exports = {
  apps: [{
    name: 'sigmi',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/sigmi',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
```

### 2. Démarrer l'application avec PM2
```bash
sudo pm2 start ecosystem.config.js
sudo pm2 save
sudo pm2 startup
```

### 3. Commandes PM2 utiles
```bash
sudo pm2 list              # Lister les applications
sudo pm2 logs sigmi         # Voir les logs
sudo pm2 restart sigmi      # Redémarrer
sudo pm2 stop sigmi         # Arrêter
sudo pm2 delete sigmi       # Supprimer
```

## Configuration Nginx

### 1. Créer le fichier de configuration
```bash
sudo nano /etc/nginx/sites-available/sigmi
```

Contenu :
```nginx
server {
    listen 80;
    server_name votre-domaine.com www.votre-domaine.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 2. Activer le site
```bash
sudo ln -s /etc/nginx/sites-available/sigmi /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Configuration SSL avec Let's Encrypt

### 1. Installer Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 2. Obtenir le certificat SSL
```bash
sudo certbot --nginx -d votre-domaine.com -d www.votre-domaine.com
```

### 3. Renouvellement automatique
Certbot configure automatiquement le renouvellement. Vérifier :
```bash
sudo certbot renew --dry-run
```

## Configuration du domaine

### 1. DNS OVH
Ajouter les enregistrements DNS suivants dans OVH :
- **Type A** : `votre-domaine.com` → IP du VPS
- **Type A** : `www.votre-domaine.com` → IP du VPS

### 2. Propagation DNS
Attendre 24-48h pour la propagation (vérifier avec `dig votre-domaine.com`)

## Processus de mise à jour

### 1. Mettre à jour le code
```bash
cd /var/www/sigmi
sudo git pull origin main
```

### 2. Mettre à jour les dépendances
```bash
npm install
```

### 3. Rebuild
```bash
npm run build
```

### 4. Redémarrer PM2
```bash
sudo pm2 restart sigmi
```

### 5. Vérifier les logs
```bash
sudo pm2 logs sigmi
```

## Sauvegardes

### 1. Base de données Supabase
Supabase gère automatiquement les sauvegardes. Configurer les rétentions dans le dashboard Supabase.

### 2. Fichiers de l'application
```bash
# Script de sauvegarde
sudo nano /usr/local/bin/backup-sigmi.sh
```

Contenu :
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/sigmi"
mkdir -p $BACKUP_DIR

# Sauvegarder le code source
tar -czf $BACKUP_DIR/sigmi_$DATE.tar.gz /var/www/sigmi

# Garder les 7 derniers jours
find $BACKUP_DIR -name "sigmi_*.tar.gz" -mtime +7 -delete
```

Rendre exécutable :
```bash
sudo chmod +x /usr/local/bin/backup-sigmi.sh
```

Ajouter au crontab pour exécution quotidienne :
```bash
sudo crontab -e
```
Ajouter :
```
0 2 * * * /usr/local/bin/backup-sigmi.sh
```

## Monitoring

### 1. Monitoring PM2
```bash
sudo pm2 monit
```

### 2. Logs Nginx
```bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### 3. Logs application
```bash
sudo pm2 logs sigmi --lines 100
```

## Différences avec Vercel

### PDF Generation
- **Vercel** : Puppeteer nécessite une configuration spécifique (variable d'environnement `PUPPETEER_EXECUTABLE_PATH`)
- **VPS** : Puppeteer fonctionne nativement avec `puppeteer` standard, ou utiliser jsPDF côté serveur comme actuellement

### Variables d'environnement
- **Vercel** : Variables configurées dans le dashboard Vercel
- **VPS** : Variables dans `.env.production` ou système

### Build et déploiement
- **Vercel** : Build automatique à chaque push sur main
- **VPS** : Build manuel ou script CI/CD (GitHub Actions)

### Images et fichiers statiques
- **Vercel** : Optimisation automatique des images
- **VPS** : Utiliser Next.js Image Optimization avec un loader adapté ou configurer Nginx

### Logs
- **Vercel** : Logs dans le dashboard Vercel
- **VPS** : Logs dans `/var/log/` et PM2

### Tâches planifiées
- **Vercel** : Cron Jobs Vercel (limités)
- **VPS** : Cron système complet (sans limitation)

## Sécurité

### 1. Firewall UFW
```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### 2. SSH
- Désactiver l'authentification par mot de passe
- Utiliser uniquement les clés SSH
- Changer le port SSH par défaut

### 3. Mises à jour automatiques
```bash
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## Dépannage

### L'application ne démarre pas
```bash
# Vérifier les logs PM2
sudo pm2 logs sigmi

# Vérifier si le port 3000 est utilisé
sudo netstat -tlnp | grep 3000

# Redémarrer PM2
sudo pm2 restart sigmi
```

### Erreur Nginx 502 Bad Gateway
```bash
# Vérifier si Next.js tourne
sudo pm2 list

# Vérifier la configuration Nginx
sudo nginx -t

# Redémarrer Nginx
sudo systemctl restart nginx
```

### Build échoue
```bash
# Nettoyer le cache
rm -rf .next
npm run build
```

## Ressources

- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [PM2 Documentation](https://pm2.keymetrics.io/docs/usage/quick-start/)
- [Nginx Reverse Proxy](https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/)
- [Let's Encrypt](https://letsencrypt.org/docs/)
