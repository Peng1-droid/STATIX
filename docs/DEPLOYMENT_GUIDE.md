# NFT Gallery Deployment Guide

## Option 1: Shared Hosting (cPanel, GoDaddy, etc.) - RECOMMENDED

Most shared hosting providers support PHP but not Node.js. Use the PHP solution:

### Files to Upload:
- `nft-gallery.html` - Your NFT gallery frontend
- `rpc-proxy.php` - PHP backend proxy
- `.htaccess` - URL rewriting rules

### Steps:
1. Upload all files to your web server
2. Make sure your hosting supports:
   - PHP 7.0+ 
   - `file_get_contents()` with HTTPS
   - URL rewriting (mod_rewrite)
3. Test the health endpoint: `https://yourdomain.com/health`
4. Access your gallery: `https://yourdomain.com/nft-gallery.html`

### Testing:
```bash
# Test health endpoint
curl https://yourdomain.com/health

# Test contract endpoint
curl https://yourdomain.com/contract/YOUR_CONTRACT_ADDRESS/totalSupply
```

---

## Option 2: VPS/Dedicated Server with Node.js

If you have full server access and can run Node.js:

### Files to Upload:
- `nft-gallery.html` - Frontend
- `rpc-proxy.js` - Node.js backend
- `package.json` - Dependencies

### Steps:
1. SSH into your server
2. Install Node.js and npm
3. Run: `npm install`
4. Start server: `npm start`
5. Configure reverse proxy (nginx/Apache) to forward requests

### Nginx Configuration Example:
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## Option 3: Cloud Platforms

### Vercel/Netlify (Static + Functions):
- Upload `nft-gallery.html` as static file
- Create serverless functions for API calls

### Heroku:
- Upload all Node.js files
- Run: `heroku create && git push heroku main`

### Railway/Render:
- Connect GitHub repository
- Auto-deploy from code

---

## Troubleshooting

### Common Issues:

1. **404 Errors**: Check if `.htaccess` is working
2. **CORS Errors**: Verify CORS headers in PHP/Node.js
3. **RPC Timeouts**: Check if hosting allows external HTTP requests
4. **PHP Errors**: Enable error reporting in PHP

### Testing Commands:
```bash
# Test PHP proxy
curl -X GET "https://yourdomain.com/health"

# Test contract data
curl -X GET "https://yourdomain.com/contract/YOUR_CONTRACT_ADDRESS/totalSupply"

# Test token data
curl -X GET "https://yourdomain.com/contract/YOUR_CONTRACT_ADDRESS/token/0"
```

### File Permissions:
- `.htaccess`: 644
- `rpc-proxy.php`: 644
- `nft-gallery.html`: 644

---

## Quick Start (Shared Hosting)

1. **Upload these files to your web server:**
   - `nft-gallery.html`
   - `rpc-proxy.php`
   - `.htaccess`

2. **Test the setup:**
   - Visit: `https://yourdomain.com/health`
   - Should return: `{"status":"ok","provider":"php-proxy"}`

3. **Access your gallery:**
   - Visit: `https://yourdomain.com/nft-gallery.html`

That's it! The PHP solution works on most shared hosting providers. 