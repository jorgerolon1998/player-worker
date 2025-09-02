FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies for building)
RUN npm install

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Remove dev dependencies and source code to reduce image size
RUN npm prune --omit=dev
RUN rm -rf src/ tsconfig.json jest.config.js

# Create data and output directories
RUN mkdir -p data output

# Expose port for API
EXPOSE 3000

# Default command (CLI)
CMD ["npm", "start"]
