FROM node:latest

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npx prisma generate

EXPOSE 4000

# Production start script:
# 1. Apply migrations
# 2. Start your server
CMD sh -c "\
  echo 'Running Prisma migrations...' && \
  npx prisma migrate deploy && \
  echo 'Starting Node server...' && \
  npm start"
