# ShareShelf-Project
ShareShelf is a web application that helps people discover and borrow items available from other people nearby.

## Local MySQL authentication

The backend and Knex migrations use a pinned MySQL RSA public key for
`caching_sha2_password`. With the local Compose database running, copy its public
key directly from the trusted container (run from the repository root):

```sh
mkdir -p backend/certificates
docker cp shareshelf-mysql:/var/lib/mysql/public_key.pem backend/certificates/mysql-public-key.pem
```

The key file is ignored by Git. Replace it only after confirming an intentional
MySQL key rotation or database volume replacement. Pinning protects the password
exchange, but without TLS it does not encrypt database traffic. Use verified TLS
outside local development.
