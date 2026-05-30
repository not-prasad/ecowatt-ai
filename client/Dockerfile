# Stage 1: Build React Application
FROM node:18-alpine AS build

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve React Application with Nginx
FROM nginx:alpine

# Copy built assets from builder stage
COPY --from=build /usr/src/app/dist /usr/share/nginx/html

# Copy custom Nginx configuration if needed (otherwise use standard default)
# Expose HTTP port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
