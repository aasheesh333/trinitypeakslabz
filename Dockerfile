FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html products.html terms.html 404.html robots.txt sitemap.xml /usr/share/nginx/html/
COPY product /usr/share/nginx/html/product
COPY assets /usr/share/nginx/html/assets

EXPOSE 80
