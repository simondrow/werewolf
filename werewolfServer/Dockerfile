# Use official Node.js image
FROM node:18

# Set working directory
WORKDIR /app

# Install dependencies first
COPY package*.json ./
RUN npm ci

# Copy project files
COPY . .

# Set environment variables (for OpenAI API keys)
# If using .env file, ensure it exists in your project root
# ENV OPENAI_API_KEY=your_api_key_here

# Expose port 3000 (or your app's port)
EXPOSE 3000

# Start the application
CMD ["node", "app.js"]