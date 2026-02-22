FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Assuming main entry is src/app.js
CMD ["npm", "start"]

EXPOSE 3000
