FROM node:latest

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Next.js dev server defaults to localhost; expose to the host:
ENV HOST=0.0.0.0
# Improves file-change detection on Docker/WSL/Windows/macOS:
ENV WATCHPACK_POLLING=true

EXPOSE 3000

# Run dev server
CMD ["npm", "run", "dev"]