FROM wordpress:6.7-php8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl unzip less \
    && rm -rf /var/lib/apt/lists/* \
    && curl -fsSL -o /usr/local/bin/wp https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar \
    && chmod +x /usr/local/bin/wp

COPY mu-plugins/ /var/www/html/wp-content/mu-plugins/
