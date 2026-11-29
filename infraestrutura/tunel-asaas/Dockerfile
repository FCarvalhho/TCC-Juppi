FROM node:24-alpine AS verificacao
WORKDIR /app
COPY proxy-webhook.mjs proxy-webhook.test.mjs ./
RUN node --test proxy-webhook.test.mjs

FROM node:24-alpine
WORKDIR /app
COPY --from=verificacao --chown=node:node /app/proxy-webhook.mjs ./
COPY --chown=node:node iniciar-proxy.mjs ./
USER node
HEALTHCHECK --interval=5s --timeout=3s --start-period=3s --retries=10 CMD node -e "require('node:http').get('http://127.0.0.1:8080/', r => process.exit(r.statusCode === 404 ? 0 : 1)).on('error', () => process.exit(1))"
CMD ["node", "iniciar-proxy.mjs"]
