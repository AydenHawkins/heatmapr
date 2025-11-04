FROM node:latest

WORKDIR /server

COPY server/ .

EXPOSE 4000

RUN nmp install

CMD [ "npm", "start" ]
