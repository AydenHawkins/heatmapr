FROM node:latest

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN apt-get update && apt-get install -y --no-install-recommends netcat-traditional && rm -rf /var/lib/apt/lists/*

RUN npx prisma generate

EXPOSE 4000

# Start script:
# 1. Wait for the database to be ready
# 2. Apply migrations 
# 3. Start your server
CMD sh -c "\
  echo 'Waiting for database...' && \
  until nc -z db 5432; do sleep 2; done && \
  echo 'Database is up! Running Prisma migrations...' && \
  npx prisma migrate deploy && \
  echo 'Starting Node server...' && \
  npm start"
