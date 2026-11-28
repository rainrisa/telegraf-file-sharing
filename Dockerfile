FROM node:slim

WORKDIR /app
COPY package.json yarn.lock ./
RUN npm install -g yarn@1.22.22 && yarn install --frozen-lockfile
COPY . .

CMD ["yarn", "start"]
