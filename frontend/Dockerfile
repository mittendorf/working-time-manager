FROM node:24-alpine

WORKDIR /app

# Next.js telemetry disable
ENV NEXT_TELEMETRY_DISABLED 1

COPY package*.json ./
RUN npm install

EXPOSE 3000

CMD ["npm", "run", "dev"]
