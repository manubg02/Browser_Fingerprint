#!/bin/bash

# SSL Certificate Generation Script for Privacy-First Fingerprinting Demo
# TFG - Manuel Bona 2025
# GitHub: https://github.com/manubg02/tfg

set -e  # Exit on any error

echo "🔐 Generating SSL Certificates for Privacy-First Fingerprinting Demo"
echo "=================================================="

# Create certs directory if it doesn't exist
if [ ! -d "certs" ]; then
    mkdir -p certs
    echo "📁 Created certs directory"
else
    echo "📁 Using existing certs directory"
fi

# Change to certs directory
cd certs

# Generate private key
echo "🔑 Generating private key..."
openssl genrsa -out key.pem 2048

# Generate certificate signing request
echo "📄 Generating certificate signing request..."
openssl req -new -key key.pem -out csr.pem -config <(
cat <<EOF
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
req_extensions = v3_req

[dn]
C=ES
ST=Madrid
L=Madrid
O=Universidad Carlos III de Madrid
OU=TFG - Manuel Bona
CN=localhost
emailAddress=manu.bona@example.com

[v3_req]
basicConstraints = CA:FALSE
keyUsage = nonRepudiation, digitalSignature, keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth, clientAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
IP.1 = 127.0.0.1
IP.2 = ::1
IP.3 = 192.168.1.30
IP.4 = 192.168.1.42
EOF
)

# Generate self-signed certificate
echo "📜 Generating self-signed certificate..."
openssl x509 -req -in csr.pem -signkey key.pem -out cert.pem -days 365 -extensions v3_req -extfile <(
cat <<EOF
[v3_req]
basicConstraints = CA:FALSE
keyUsage = nonRepudiation, digitalSignature, keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth, clientAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
IP.1 = 127.0.0.1
IP.2 = ::1
IP.3 = 192.168.1.30
IP.4 = 192.168.1.42
EOF
)

# Clean up CSR file
rm csr.pem

# Set appropriate permissions
chmod 600 key.pem
chmod 644 cert.pem

echo ""
echo "✅ SSL Certificates generated successfully!"
echo ""
echo "📋 Certificate Details:"
echo "  🔑 Private Key: certs/key.pem"
echo "  📜 Certificate: certs/cert.pem"
echo "  🕐 Valid for: 365 days"
echo "  🌐 Valid domains: localhost, 127.0.0.1, local network IPs"
echo ""
echo "🚀 You can now run your servers with HTTPS support:"
echo "  • Demo server: npm run dev (https://localhost:3001)"
echo "  • API server: npm run start (https://localhost:3443)"
echo ""
echo "⚠️  Note: These are self-signed certificates for development."
echo "    Your browser will show a security warning - click 'Advanced' and 'Proceed to localhost'"
echo ""
echo "🔧 For production, obtain certificates from a Certificate Authority like Let's Encrypt"