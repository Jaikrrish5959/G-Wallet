FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
# Install all dependencies for build
RUN npm install

COPY . .

# Build the frontend
RUN npm run build

# Expose port 3000 as per requirements
EXPOSE 3000

ENV PORT=3000
ENV BACKEND_URL=http://backend:4000

CMD ["npm", "start"]
