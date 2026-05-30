# Use official Node.js runtime as parent image
FROM node:18-alpine

# Install Tesseract OCR dependencies (required by tesseract.js if running locally, or standard system tools)
RUN apk add --no-cache tesseract-ocr tesseract-ocr-data-eng tesseract-ocr-data-mar

# Set the working directory
WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy remaining source code
COPY . .

# Expose backend API port
EXPOSE 5000

# Start server
CMD ["node", "server.js"]
