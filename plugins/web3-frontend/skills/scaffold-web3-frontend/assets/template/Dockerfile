FROM node:24.13.0 AS build

WORKDIR /app

COPY package.json ./
RUN npm install

ARG VITE_ENVIRONMENT
ARG VITE_APP_KIT_PROJECT_ID
ARG VITE_CHAIN_IDS

RUN test -n "${VITE_ENVIRONMENT}" && \
    test -n "${VITE_APP_KIT_PROJECT_ID}" && \
    test -n "${VITE_CHAIN_IDS}" && \
    { \
      echo "VITE_ENVIRONMENT=${VITE_ENVIRONMENT}"; \
      echo "VITE_APP_KIT_PROJECT_ID=${VITE_APP_KIT_PROJECT_ID}"; \
      echo "VITE_CHAIN_IDS=${VITE_CHAIN_IDS}"; \
    } > .env

COPY . .
RUN npm run build

FROM nginx:1.28.1-alpine3.23

COPY ./nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /var/www/html/

EXPOSE 80

ENTRYPOINT ["nginx","-g","daemon off;"]
