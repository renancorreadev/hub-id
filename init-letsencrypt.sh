#!/bin/bash

# Configuration
DOMAINS=("kyc.hubweb3.com" "kycapi.hubweb3.com")
EMAIL="admin@hubweb3.com"  # Change this to your email
DATA_PATH="./certbot"
STAGING=0  # Set to 1 for testing (to avoid rate limits)

echo "=========================================="
echo "Let's Encrypt SSL Certificate Setup"
echo "=========================================="
echo ""
echo "Domains: ${DOMAINS[*]}"
echo ""

# Create directories
mkdir -p "$DATA_PATH/conf"
mkdir -p "$DATA_PATH/www"

# Create temporary nginx config for initial certificate
echo "Creating temporary nginx config..."
cat > ./nginx-init.conf << 'EOF'
events {
    worker_connections 1024;
}

http {
    server {
        listen 80;
        server_name kyc.hubweb3.com kycapi.hubweb3.com;

        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }

        location / {
            return 200 'Waiting for SSL certificate...';
            add_header Content-Type text/plain;
        }
    }
}
EOF

# Stop existing containers
echo "Stopping existing containers..."
docker compose down 2>/dev/null || true
docker compose -f docker-compose.prod.yml down 2>/dev/null || true

# Start nginx with temporary config
echo "Starting nginx for certificate generation..."
docker run -d --rm --name nginx-init \
    -p 80:80 \
    -v $(pwd)/nginx-init.conf:/etc/nginx/nginx.conf:ro \
    -v $(pwd)/certbot/www:/var/www/certbot:ro \
    nginx:alpine

# Wait for nginx to start
sleep 3

# Staging argument
if [ $STAGING -eq 1 ]; then
    STAGING_ARG="--staging"
    echo "Running in STAGING mode (test certificates)"
else
    STAGING_ARG=""
    echo "Running in PRODUCTION mode"
fi

# Request certificates for each domain
for DOMAIN in "${DOMAINS[@]}"; do
    echo ""
    echo "Requesting certificate for: $DOMAIN"
    echo "----------------------------------------"

    docker run --rm \
        -v $(pwd)/certbot/conf:/etc/letsencrypt \
        -v $(pwd)/certbot/www:/var/www/certbot \
        certbot/certbot certonly \
        --webroot \
        --webroot-path=/var/www/certbot \
        $STAGING_ARG \
        --email $EMAIL \
        --agree-tos \
        --no-eff-email \
        -d $DOMAIN
done

# Stop temporary nginx
echo ""
echo "Stopping temporary nginx..."
docker stop nginx-init 2>/dev/null || true

# Clean up
rm -f nginx-init.conf

# Check certificates
echo ""
echo "=========================================="
echo "Certificate Status:"
echo "=========================================="

ALL_CERTS_OK=true
for DOMAIN in "${DOMAINS[@]}"; do
    if [ -f "$DATA_PATH/conf/live/$DOMAIN/fullchain.pem" ]; then
        echo "  [OK] $DOMAIN"
    else
        echo "  [FAILED] $DOMAIN"
        ALL_CERTS_OK=false
    fi
done

echo ""
if [ "$ALL_CERTS_OK" = true ]; then
    echo "=========================================="
    echo "All SSL Certificates obtained successfully!"
    echo "=========================================="
    echo ""
    echo "Now run:"
    echo "  docker compose -f docker-compose.prod.yml up -d --build"
    echo ""
    echo "Your sites will be available at:"
    echo "  - https://kyc.hubweb3.com (Frontend)"
    echo "  - https://kycapi.hubweb3.com (API)"
    echo ""
else
    echo "=========================================="
    echo "ERROR: Some certificates failed"
    echo "=========================================="
    echo ""
    echo "Make sure:"
    echo "1. DNS for both domains points to this server ($(curl -s ifconfig.me))"
    echo "2. Port 80 is accessible from the internet"
    echo ""
fi
